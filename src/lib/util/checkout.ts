// Ödeme adımlarının saf kararları: adresin il/ilçesi ve telefonu tamam mı,
// kargo teklifi bayat mı, ?error= kodunun metni, siparişin teslimat satırı.
// Sunucu (lib/data) ve istemci (modules/checkout) aynı kararı verir.

import type { ShippingQuote } from "./free-shipping"
import type { ShopperDelivery } from "./delivery"
import { isTurkey } from "./country"
import { normalizeTrPhone } from "./phone"
import { TR_CITIES_DISTRICTS } from "./tr-cities-districts"

type AddressLike = {
  city?: string | null
  province?: string | null
  country_code?: string | null
  phone?: string | null
}

/** "İlçe / İl" (il city'de, ilçe province'ta); boş parçalar atlanır. */
export function addressPlace(a?: AddressLike | null): string {
  if (!a) return ""

  return [a.province, a.city]
    .map((p) => p?.trim())
    .filter(Boolean)
    .join(" / ")
}

/** Türkiye adresinde il listede, ilçe o ilin listesinde mi (yurt dışında yalnız il dolu mu). */
export function hasValidRegion(a?: AddressLike | null): boolean {
  if (!a) return false
  const city = a.city?.trim() ?? ""
  const province = a.province?.trim() ?? ""
  if (!isTurkey(a.country_code)) return !!city
  if (!Object.prototype.hasOwnProperty.call(TR_CITIES_DISTRICTS, city)) return false

  return TR_CITIES_DISTRICTS[city].includes(province)
}

/**
 * Kayıtlı adres ödeme adımında doğrudan kullanılabilir mi: geçerli il/ilçe ve
 * Türkiye telefonu var. Değilse form tamamlanmak üzere açılır.
 */
export function isAddressComplete(a?: AddressLike | null): boolean {
  return hasValidRegion(a) && !!normalizeTrPhone(a?.phone)
}

/** Adres formunun il/ilçe hatası; geçerliyse null. */
export function regionError(a?: AddressLike | null): string | null {
  if (hasValidRegion(a)) return null
  if (!isTurkey(a?.country_code)) return "Lütfen şehir girin."

  return a?.city && Object.prototype.hasOwnProperty.call(TR_CITIES_DISTRICTS, a.city.trim())
    ? "Lütfen ilçe seçin."
    : "Lütfen il ve ilçe seçin."
}

/**
 * Seçili teslimat yeniden fiyatlanmalı mı: teslimat seçili ve bedeli dtm'nin
 * şimdiki teklifine uymuyor (adres ya da sepet değişti). Teklif okunamadıysa
 * hayır (bilinmeyene göre sepete dokunulmaz).
 */
export function needsRequote(
  quote: Pick<ShippingQuote, "stale"> | null | undefined,
  cart: { shipping_methods?: unknown[] | null } | null | undefined
): boolean {
  return !!quote?.stale && (cart?.shipping_methods?.length ?? 0) > 0
}

// --- ?error= kodları -----------------------------------------------------------

const ERROR_MESSAGES: Record<string, string> = {
  payment_failed: "Ödeme alınamadı. Kart bilgilerinizi kontrol edip tekrar deneyin.",
  payment_declined: "Ödemeniz bankanız tarafından onaylanmadı. Başka bir kartla tekrar deneyebilirsiniz.",
  payment_canceled: "Ödeme iptal edildi. Sepetiniz korundu; dilerseniz tekrar deneyebilirsiniz.",
  payment_cancelled: "Ödeme iptal edildi. Sepetiniz korundu; dilerseniz tekrar deneyebilirsiniz.",
  payment_expired: "Ödeme oturumunun süresi doldu. Lütfen tekrar deneyin.",
  payment_unavailable: "Ödeme sistemi şu anda yanıt vermiyor. Lütfen biraz sonra tekrar deneyin.",
  cart_changed: "Sepetiniz ödeme sırasında değişti. Lütfen tutarı kontrol edip tekrar deneyin.",
  total_mismatch: "Sepet tutarı değişti. Lütfen güncel tutarı kontrol edip tekrar deneyin.",
  shipping_required: "Lütfen bir teslimat yöntemi seçin.",
  address_required: "Lütfen teslimat adresinizi tamamlayın.",
}

export const GENERIC_CHECKOUT_ERROR = "Ödeme tamamlanamadı. Lütfen bilgilerinizi kontrol edip tekrar deneyin."

/**
 * ?error= kodunun sabit Türkçe metni. Bilinmeyen kodda genel metin; sorgu
 * metni hiçbir zaman olduğu gibi gösterilmez. Kod yoksa null.
 */
export function checkoutErrorMessage(code?: string | null): string | null {
  const key = (code ?? "").trim().toLowerCase()
  if (!key) return null

  return Object.prototype.hasOwnProperty.call(ERROR_MESSAGES, key) ? ERROR_MESSAGES[key] : GENERIC_CHECKOUT_ERROR
}

// --- Siparişin teslimat satırı ---------------------------------------------------

/**
 * Siparişin "Yöntem" satırı. Sipariş kaydındaki seçenek adı ("Yurtiçi Kargo -
 * Standart" gibi) mağaza teslimatlı siparişte yanlış olur; o yüzden taşıyıcı
 * adı yazılmaz. dtm'nin mağaza teslimatları biliniyorsa (oturumlu müşteri)
 * hangi mağazanın hangi ile teslim ettiği ayrıca yazılır.
 */
export function orderShippingLabel(deliveries?: Pick<ShopperDelivery, "seller_name" | "province">[] | null): {
  title: string
  detail: string | null
} {
  const title = "Kargo ve teslimat"
  if (!deliveries?.length) return { title, detail: null }
  const parts = Array.from(
    new Set(deliveries.map((d) => [d.seller_name, d.province ? `(${d.province})` : ""].filter(Boolean).join(" ")))
  ).filter(Boolean)

  return { title, detail: parts.length ? `Mağaza teslimatı: ${parts.join(", ")}` : "Mağaza teslimatı" }
}

// --- Teslimat seçeneğinin adı ------------------------------------------------------

/**
 * Teslimat seçeneğinin ekrandaki adı, dtm teklifinden: taşıyıcı adı ve sabit
 * süre sözü verilmez (seçeneğin kayıttaki adı "Yurtiçi Kargo - Standart" gibi
 * olabilir; gönderiyi satıcı hazırlar, süre ürün sayfasında yazar). Mağaza
 * teslimatında mağazanın bildirdiği tahmini süre yazılır.
 */
export function deliveryOptionLabel(
  quote: Pick<ShippingQuote, "sellers"> | null | undefined
): { title: string; subtitle: string; short: string } {
  const sellers = quote?.sellers ?? []
  const own = sellers.filter((s) => s.mode === "seller")
  const leadDays = Math.max(0, ...own.map((s) => s.lead_days ?? 0))

  if (sellers.length > 0 && own.length === sellers.length) {
    return {
      title: "Mağaza teslimatı",
      subtitle: leadDays ? `Mağaza kendi aracıyla teslim eder · tahmini ${leadDays} gün` : "Mağaza kendi aracıyla teslim eder",
      short: "Mağaza teslimatı",
    }
  }
  if (own.length > 0) {
    return {
      title: "Kargo ve mağaza teslimatı",
      subtitle: "Ürünlerin bir kısmı kargoyla, bir kısmı mağazanın kendi aracıyla teslim edilir",
      short: "Kargo ve mağaza teslimatı",
    }
  }

  return {
    title: "Kargo ile gönderim",
    subtitle: "Siparişiniz satıcı tarafından hazırlanıp kargoya verilir",
    short: "Kargo ile gönderim",
  }
}
