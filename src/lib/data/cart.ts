"use server"

import { StoreCart, StoreCartShippingOption, StoreCartUpdate } from "types/store"
import { revalidateTag } from "next/cache"
import { headers as nextHeaders } from "next/headers"
import { redirect } from "next/navigation"

import { GobitError, gobitData, gobitFetch } from "@lib/gobit/client"
import {
  Completed,
  GobitCart,
  PaymentOutcome,
  finishPayment as finishGobitPayment,
  openIyzico,
  openedPayment,
  rememberPaymentChoice,
  toCart,
  toShippingOption,
  withdrawPayment,
} from "@lib/gobit/cart"
import {
  getAuthHeaders,
  getCacheTag,
  getCartId,
  getRefCode,
  removeCartId,
  rememberOrderToken,
  setCartId,
} from "./cookies"
import { getRegion, retrieveRegion } from "./regions"
import type { ShippingQuote } from "@lib/util/free-shipping"
import { normalizeCountryCode } from "@lib/util/country"
import { normalizeTrPhone, phoneError } from "@lib/util/phone"
import { regionError } from "@lib/util/checkout"
import { firstInvoiceError, invoiceMetadata, validateInvoice } from "@lib/util/tax-id"
import { acceptCartAgreements } from "@lib/gobit/agreements"
import { shopperIpFrom, type AcceptedHashes } from "@lib/util/agreements"
import { paymentOpenErrorMessage, safePaymentPageUrl, PAYMENT_OPEN_FAILED } from "@lib/util/iyzico-payment"

// gobit sepeti (/store/v1/carts). Sepet kimliği vitrinin çerezinde
// (_dt_cart_id); oturum varsa istekler onun çerezini de taşır.

const message = (e: unknown) =>
  e instanceof GobitError ? e.message : e instanceof Error ? e.message : String(e)

async function invalidateCart() {
  revalidateTag(await getCacheTag("carts"))
  revalidateTag(await getCacheTag("fulfillment"))
}

async function readCart(id: string, fresh = false): Promise<GobitCart> {
  return gobitData<GobitCart>(`/store/v1/carts/${id}`, { headers: await getAuthHeaders(), cache: "no-store", fresh })
}

/** Sepetin seçili teslimatlarını siler; silinenlerin seçenek kimliklerini döner. */
async function dropShippingMethods(cartId: string, headers: Record<string, string>): Promise<string[]> {
  const cart = await gobitData<GobitCart>(`/store/v1/carts/${cartId}`, { headers, cache: "no-store", fresh: true })
  const methods = cart.shipping_methods ?? []
  for (const m of methods) {
    await gobitFetch(`/store/v1/carts/${cartId}/shipping-methods/${encodeURIComponent(m.id)}`, {
      method: "DELETE",
      headers,
    }).catch((e) => {
      if (!(e instanceof GobitError && e.status === 404)) throw e
    })
  }

  return Array.from(new Set(methods.map((m) => m.shipping_option_id).filter(Boolean)))
}

/**
 * Satırlar değişince teslimatı yeniden seçer: gobit kargo bedelini teslimat
 * eklenirken bir kez hesaplar (desi ve satıcı eşiği), sepet sonradan değişirse
 * eski bedel kalırdı. Seçili teslimat silinip aynı seçenekle yeniden eklenir;
 * seçenek artık sunulmuyorsa teslimat seçilmemiş kalır (ödeme adımı yeniden ister).
 */
async function rechooseShipping(cartId: string) {
  const headers = await getAuthHeaders()
  try {
    const options = await dropShippingMethods(cartId, headers)
    for (const option of options) {
      await gobitFetch(`/store/v1/carts/${cartId}/shipping-methods`, {
        method: "POST",
        headers,
        body: { shipping_option_id: option },
      }).catch(() => {})
    }
  } catch {
    // Sepet okunamadıysa satır yazımı yine de geçerli; teslimat ödeme adımında seçilir.
  }
}

/**
 * Çerezdeki sepetin seçili teslimatını yeniden seçer (dtm teklifi "stale":
 * seçili teslimatın bedeli şimdiki teklife uymuyor). Ödeme sayfası çizilirken
 * çağrılır; önbellek etiketi tazelenmez (sepet ve teklif okumaları önbelleksiz).
 */
export async function requoteShipping(): Promise<boolean> {
  const cartId = await getCartId()
  if (!cartId) return false
  await rechooseShipping(cartId)

  return true
}

/** Sepet; kimlik verilmezse çerezdeki. Bulunamazsa çerez silinir. */
export async function retrieveCart(cartId?: string, _fields?: string, opts?: { fresh?: boolean }) {
  const id = cartId || (await getCartId())
  if (!id) return null

  try {
    const c = await readCart(id, !!opts?.fresh)
    if (c.completed_at) {
      await removeCartId()
      return null
    }

    return await toCart(c, await retrieveRegion(c.region_id))
  } catch (e) {
    if (e instanceof GobitError && e.status === 404) await removeCartId()
    return null
  }
}

/** gobit toplamları her okumada günceldir (totals_stale); ayrı bir tazeleme yok. */
export async function refreshCartPrices(_cartId?: string) {}

export async function getOrSetCart(countryCode: string) {
  const region = await getRegion(countryCode)
  if (!region) throw new Error(`Region not found for country code: ${countryCode}`)

  const existing = await retrieveCart()
  if (existing) return existing

  const headers = await getAuthHeaders()
  const customer = headers.cookie
    ? await gobitData<{ customer_id: string }>("/store/v1/auth/session", { headers, cache: "no-store" })
        .then((s) => s.customer_id)
        .catch(() => undefined)
    : undefined
  // Pazarlamacı bağlantısıyla gelinmişse kod sepete yazılır: gobit sepetin
  // metadata'sını yalnız açılışta alır; sipariş bölünürken alıcı pazarlamacıya
  // bağlanır (dtm pazarlamaci.go, ilk bağlantı geçerli).
  const ref = await getRefCode()
  const created = await gobitData<GobitCart>("/store/v1/carts", {
    method: "POST",
    headers,
    body: {
      country_code: countryCode,
      ...(customer ? { customer_id: customer } : {}),
      ...(ref ? { metadata: { marketer_ref: ref } } : {}),
    },
  })
  await setCartId(created.id)
  await invalidateCart()

  return toCart(created, region)
}

const addressBody = (a: Record<string, unknown>) => ({
  first_name: a.first_name || "",
  last_name: a.last_name || "",
  company: a.company || "",
  address_1: a.address_1 || "",
  address_2: a.address_2 || "",
  city: a.city || "",
  province: a.province || "",
  postal_code: a.postal_code || "",
  country_code: normalizeCountryCode(String(a.country_code || "tr")),
  phone: a.phone || "",
  // Fatura adresinin fatura bilgileri (invoice_type, tckn, company_title, tax_office, vkn).
  ...(a.metadata && typeof a.metadata === "object" ? { metadata: a.metadata } : {}),
})

export async function updateCart(data: StoreCartUpdate) {
  const cartId = await getCartId()
  if (!cartId) throw new Error("No existing cart found, please create one before updating")
  const headers = await getAuthHeaders()

  try {
    if (data.email !== undefined || data.customer_id !== undefined) {
      await gobitFetch(`/store/v1/carts/${cartId}`, {
        method: "POST",
        headers,
        body: {
          ...(data.email !== undefined ? { email: data.email } : {}),
          ...(data.customer_id ? { customer_id: data.customer_id } : {}),
        },
      })
    }
    if (data.shipping_address) {
      await gobitFetch(`/store/v1/carts/${cartId}/shipping-address`, {
        method: "PUT",
        headers,
        body: addressBody(data.shipping_address),
      })
    }
    if (data.billing_address) {
      await gobitFetch(`/store/v1/carts/${cartId}/billing-address`, {
        method: "PUT",
        headers,
        body: addressBody(data.billing_address),
      })
    }
    if (Array.isArray(data.promo_codes)) {
      for (const code of data.promo_codes) {
        await gobitFetch(`/store/v1/carts/${cartId}/promotions`, { method: "POST", headers, body: { code } })
      }
    }
  } catch (e) {
    throw new Error(message(e))
  }
  // İndirim satıcı ara toplamını, dolayısıyla ücretsiz kargo eşiğini; adres
  // (il) mağaza teslimatının ücretini değiştirebilir: seçili teslimat yeniden
  // seçilip yeni bedelle fiyatlanır.
  if ((Array.isArray(data.promo_codes) && data.promo_codes.length) || data.shipping_address) await rechooseShipping(cartId)
  await invalidateCart()

  return retrieveCart(cartId)
}

async function addLine(cartId: string, variantId: string, quantity: number) {
  try {
    await gobitFetch(`/store/v1/carts/${cartId}/line-items`, {
      method: "POST",
      headers: await getAuthHeaders(),
      body: { variant_id: variantId, quantity },
    })
  } catch (e) {
    throw new Error(message(e))
  }
}

export async function addToCart({
  variantId,
  quantity,
  countryCode,
}: {
  variantId: string
  quantity: number
  countryCode: string
}) {
  if (!variantId) throw new Error("Missing variant ID when adding to cart")
  const cart = await getOrSetCart(countryCode)
  if (!cart) throw new Error("Error retrieving or creating cart")

  await addLine(cart.id, variantId, quantity)
  if (cart.shipping_methods?.length) await rechooseShipping(cart.id)
  await invalidateCart()
}

/** Birden çok varyantı sırayla sepete ekler (Hazırlık Asistanı "Tümünü Sepete Ekle"). */
export async function addMultipleToCart({
  items,
  countryCode,
}: {
  items: { variantId: string; quantity: number }[]
  countryCode: string
}) {
  const wanted = items.filter((it) => it.variantId)
  if (!wanted.length) return
  const cart = await getOrSetCart(countryCode)
  if (!cart) throw new Error("Error retrieving or creating cart")
  for (const it of wanted) await addLine(cart.id, it.variantId, Math.max(1, it.quantity || 1))
  if (cart.shipping_methods?.length) await rechooseShipping(cart.id)
  await invalidateCart()
}

export async function updateLineItem({ lineId, quantity }: { lineId: string; quantity: number }) {
  if (!lineId) throw new Error("Missing lineItem ID when updating line item")
  const cartId = await getCartId()
  if (!cartId) throw new Error("Missing cart ID when updating line item")

  try {
    await gobitFetch(`/store/v1/carts/${cartId}/line-items/${lineId}`, {
      method: "PATCH",
      headers: await getAuthHeaders(),
      body: { quantity },
    })
  } catch (e) {
    throw new Error(message(e))
  }
  await rechooseShipping(cartId)
  await invalidateCart()
}

export async function deleteLineItem(lineId: string) {
  if (!lineId) throw new Error("Missing lineItem ID when deleting line item")
  const cartId = await getCartId()
  if (!cartId) throw new Error("Missing cart ID when deleting line item")

  try {
    await gobitFetch(`/store/v1/carts/${cartId}/line-items/${lineId}`, {
      method: "DELETE",
      headers: await getAuthHeaders(),
    })
  } catch (e) {
    throw new Error(message(e))
  }
  await rechooseShipping(cartId)
  await invalidateCart()
}

/**
 * Teslimatı seçer. Önce sepetin seçili teslimatları silinir: gobit aynı
 * seçeneği ikinci kez reddeder (409), başka bir seçeneği ise eskisinin yanına
 * ekler (ikisi de ücretlenirdi).
 */
export async function setShippingMethod({ cartId, shippingMethodId }: { cartId: string; shippingMethodId: string }) {
  try {
    const headers = await getAuthHeaders()
    await dropShippingMethods(cartId, headers)
    await gobitFetch(`/store/v1/carts/${cartId}/shipping-methods`, {
      method: "POST",
      headers,
      body: { shipping_option_id: shippingMethodId },
    })
  } catch (e) {
    throw new Error(message(e))
  }
  await invalidateCart()
}

/**
 * Ödeme yöntemi seçimi. iyzico oturumu tutar ve adres kesinleşince, son adımda
 * açılır (openIyzicoPayment); burada yalnız seçim tutulur.
 */
export async function initiatePaymentSession(
  cart: StoreCart,
  data: { provider_id: string }
) {
  await rememberPaymentChoice(cart.id, data.provider_id)
  await invalidateCart()

  return { payment_collection: null }
}

export async function applyPromotions(codes: string[]) {
  await updateCart({ promo_codes: codes })
}

export async function submitPromotionForm(currentState: unknown, formData: FormData) {
  const code = formData.get("code") as string
  try {
    await applyPromotions([code])
  } catch (e) {
    return (e as Error).message
  }
}

type AddressFields = { city?: string | null; province?: string | null; country_code?: string | null }

export async function setAddresses(currentState: unknown, formData: FormData) {
  try {
    if (!formData) throw new Error("No form data found when setting addresses")
    const cartId = await getCartId()
    if (!cartId) throw new Error("No existing cart found when setting addresses")

    // Adres alanları metin girişleri: FormData değerleri string (yoksa null).
    const field = (name: string) => formData.get(name) as string | null
    const pick = (prefix: string) => ({
      first_name: field(`${prefix}.first_name`),
      last_name: field(`${prefix}.last_name`),
      address_1: field(`${prefix}.address_1`),
      address_2: field(`${prefix}.address_2`) || "",
      company: field(`${prefix}.company`),
      postal_code: field(`${prefix}.postal_code`),
      city: field(`${prefix}.city`),
      country_code: field(`${prefix}.country_code`),
      province: field(`${prefix}.province`),
      phone: field(`${prefix}.phone`),
    })
    // Teslimat adresi: telefon zorunlu (Türkiye numarası, "+90…" biçimine
    // çevrilir), il/ilçe listeden.
    const shipping = pick("shipping_address")
    const shippingProblem = phoneError(shipping.phone as string) || regionError(shipping as AddressFields)
    if (shippingProblem) return shippingProblem
    shipping.phone = normalizeTrPhone(shipping.phone as string)

    // Fatura bilgileri her zaman sorulur ve fatura adresinin metadata'sına
    // yazılır (address_2'ye değil). Fatura adresi teslimat adresiyle aynıysa
    // da fatura adresi gönderilir: teslimat adresinin kopyası, bu metadata ile.
    const { info, errors } = validateInvoice({
      invoice_type: formData.get("invoice.type") as string,
      tckn: formData.get("invoice.tckn") as string,
      company_title: formData.get("invoice.company_title") as string,
      tax_office: formData.get("invoice.tax_office") as string,
      vkn: formData.get("invoice.vkn") as string,
    })
    const invoiceProblem = firstInvoiceError(errors)
    if (invoiceProblem) return invoiceProblem

    const same = formData.get("same_as_billing") === "on"
    const billing = same ? { ...shipping } : pick("billing_address")
    if (!same) {
      const billingRegion = regionError(billing as AddressFields)
      if (billingRegion) return `Fatura adresi: ${billingRegion}`
      const billingPhone = ((billing.phone as string) || "").trim()
      if (billingPhone) {
        const normalized = normalizeTrPhone(billingPhone)
        if (!normalized) return `Fatura adresi: ${phoneError(billingPhone)}`
        billing.phone = normalized
      } else {
        billing.phone = shipping.phone
      }
    }

    const data: StoreCartUpdate = {
      shipping_address: shipping,
      billing_address: { ...billing, metadata: invoiceMetadata(info) },
      email: formData.get("email") as string,
    }
    await updateCart(data)
  } catch (e) {
    return (e as Error).message
  }

  redirect(`/${formData.get("shipping_address.country_code")}/checkout?step=delivery`)
}

async function settle(done: Completed) {
  await rememberOrderToken(done.order_id, done.order_token)
  await removeCartId()
  revalidateTag(await getCacheTag("carts"))
  revalidateTag(await getCacheTag("orders"))
}

/** Ödemeyi açan eylemlerin hata yanıtı; agreements_changed: belgeleri yeniden oku ve göster. */
export type PaymentStartError = { error: string; agreements_changed?: boolean }

/**
 * Ödemesi sayfasız sağlayıcıyla (manual) sepeti tamamlar ve siparişe gider.
 * Önce gösterilen belgelerin kabulü kaydedilir (accepted: gösterilen metnin
 * özetleri); kaydedilemezse sipariş verilmez ve hata döner.
 * iyzico'nun tamamlaması ödeme sonuç sayfasındadır (finishPayment).
 */
export async function placeOrder(accepted?: AcceptedHashes): Promise<PaymentStartError | void> {
  const id = await getCartId()
  if (!id) return { error: "Sepet bulunamadı." }

  const headers = await getAuthHeaders()
  const acceptance = await acceptCartAgreements(id, accepted, headers)
  if (!acceptance.ok) return { error: acceptance.error, agreements_changed: acceptance.agreementsChanged }

  const cart = await readCart(id)
  let done: Completed
  try {
    done = await gobitData<Completed>(`/store/v1/carts/${id}/complete`, {
      method: "POST",
      headers,
      body: { payment_provider_id: "manual", expected_total: cart.total },
    })
  } catch (e) {
    throw new Error(message(e))
  }
  await settle(done)
  const countryCode = (cart.shipping_address?.country_code || "tr").toLowerCase()
  redirect(`/${countryCode}/order/${done.order_id}/confirmed`)
}

/**
 * iyzico ödeme oturumunu açar ve ödeme sayfasının (iyzico'nun barındırdığı
 * sayfa; taksit ve 3D Secure orada) adresini ya da hatayı döner. Tarayıcı
 * oraya tam sayfa yönlenir; oturum kimliği ve tamamlama sırrı HttpOnly
 * çerezde kalır, hiçbir URL'ye girmez.
 *
 * Oturum açılmadan ÖNCE alışverişçinin gördüğü belgelerin kabulü (accepted:
 * gösterilen metnin özetleri) adresi ve tarayıcısıyla gobit'e yazılır; sepet
 * gösterildikten sonra değiştiyse (409) ya da kabul kaydedilemezse ödeme
 * açılmaz. Açılış hatası (ör. bir satıcının ödeme hesabı tamamlanmamış)
 * Türkçe metniyle döner.
 */
export async function openIyzicoPayment(
  accepted?: AcceptedHashes
): Promise<{ payment_page_url?: string; error?: string; agreements_changed?: boolean }> {
  const id = await getCartId()
  if (!id) return { error: "Sepet bulunamadı." }
  const headers = await getAuthHeaders()
  const acceptance = await acceptCartAgreements(id, accepted, headers)
  if (!acceptance.ok) return { error: acceptance.error, agreements_changed: acceptance.agreementsChanged }
  try {
    const ip = shopperIpFrom(await nextHeaders()) || "127.0.0.1"
    const opened = await openIyzico(await readCart(id, true), ip, headers)
    const url = safePaymentPageUrl(opened.data.payment_page_url)

    return url ? { payment_page_url: url } : { error: PAYMENT_OPEN_FAILED }
  } catch (e) {
    if (e instanceof GobitError) return { error: paymentOpenErrorMessage(e) }
    return { error: PAYMENT_OPEN_FAILED }
  }
}

/**
 * iyzico dönüşünde sepeti açık ödemeyle tamamlar. gobit sepeti ödeme
 * bildirilince kendisi de tamamlar (ADR 0438); bu çağrı o durumda aynı
 * siparişi verir. Sipariş oluştuysa jetonu saklanır ve sepet çerezi silinir.
 */
export async function finishPayment(): Promise<PaymentOutcome> {
  const outcome = await finishGobitPayment(await getAuthHeaders())
  if ("order" in outcome) await settle(outcome.order)

  return outcome
}

/**
 * iyzico ödemeyi reddetti: açık ödeme geri çekilir ki bir sonraki deneme
 * yeni bir ödeme sayfası açsın (sepet korunur). Dönüşte adı geçen oturum
 * çerezdekinden başkaysa (daha yeni bir ödeme açılmış) dokunulmaz.
 */
export async function withdrawFailedPayment(sessionId?: string | null) {
  const p = await openedPayment()
  if (!p) return
  if (sessionId && p.sessionId !== sessionId) return
  await withdrawPayment(await getAuthHeaders())
  await invalidateCart()
}

/** Açık ödemeyi geri çeker (ödemeden vazgeçildiğinde). */
export async function cancelPayment() {
  await withdrawPayment(await getAuthHeaders())
  await invalidateCart()
}

/** Tek bölge (Türkiye): bölge değişimi yalnız adresi değiştirir. */
export async function updateRegion(countryCode: string, currentPath: string) {
  redirect(`/${countryCode}${currentPath}`)
}

export async function listCartOptions() {
  const cartId = await getCartId()
  if (!cartId) return { shipping_options: [] as StoreCartShippingOption[] }
  const options = await gobitData<{ id: string; name: string; amount: number; currency_code: string }[]>(
    `/store/v1/carts/${cartId}/shipping-options`,
    { headers: await getAuthHeaders(), cache: "no-store" }
  ).catch(() => [])

  return { shipping_options: options.map(toShippingOption) }
}

/**
 * dtm'nin kargo teklifi: sepetin şimdiki hâliyle desi ve satıcı eşiklerine
 * göre kargo bedeli, satıcı satıcı. Okunamazsa null.
 */
export async function getShippingQuote(cartId?: string, fresh = false): Promise<ShippingQuote | null> {
  const id = cartId || (await getCartId())
  if (!id) return null

  return gobitData<ShippingQuote>(`/store/v1/dtm/shipping-quote`, {
    query: { cart_id: id },
    headers: await getAuthHeaders(),
    cache: "no-store",
    fresh,
  }).catch(() => null)
}

/** Kargo yöntemi seçilmeden önceki tahmin (dtm'nin kargo teklifi). */
export async function estimateShipping(cartId: string): Promise<{ amount: number; free: boolean } | null> {
  const quote = await getShippingQuote(cartId)
  if (!quote) return null

  return { amount: quote.amount, free: quote.free }
}
