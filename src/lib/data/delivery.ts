"use server"

import { revalidatePath, revalidateTag } from "next/cache"

import { GobitError, gobitData } from "@lib/gobit/client"
import type { ProductDelivery, ShopperDelivery } from "@lib/util/delivery"
import { getAuthHeaders, getCacheTag } from "./cookies"

// Mağaza teslimatı (dtm teslimat.go, /store/v1/dtm/...): ürünün teslim şekli
// herkese açık, ürün verisi gibi önbellekli okunur; siparişin teslimatları
// müşterinin oturumuyla, önbelleksiz.

const message = (e: unknown) =>
  e instanceof GobitError ? e.message : e instanceof Error ? e.message : String(e)

/** Ürünün teslim şekli (gobit ürün kimliğiyle); okunamazsa null (sayfa kargo varsayar). */
export async function getProductDelivery(productId: string): Promise<ProductDelivery | null> {
  if (!productId) return null

  return gobitData<ProductDelivery>(`/store/v1/dtm/products/${encodeURIComponent(productId)}/delivery`, {
    // Ürün verisiyle aynı tazelik: 30 sn ve "products" etiketi (/api/revalidate).
    next: { revalidate: 30, tags: ["products"] },
  }).catch(() => null)
}

/** Siparişin mağaza teslimatlı alt siparişleri; oturum yoksa ya da okunamazsa boş. */
export async function listOrderDeliveries(orderId: string): Promise<ShopperDelivery[]> {
  const headers = await getAuthHeaders()
  if (!headers.cookie || !orderId) return []

  return gobitData<ShopperDelivery[]>(`/store/v1/dtm/orders/${encodeURIComponent(orderId)}/deliveries`, {
    headers,
    cache: "no-store",
  }).catch(() => [])
}

export type DeliveryActionResult = {
  success: boolean
  error: string | null
  deliveries: ShopperDelivery[] | null
}

async function afterAction() {
  const tag = await getCacheTag("orders")
  if (tag) revalidateTag(tag)
  revalidatePath("/[countryCode]/account/orders/details/[id]", "page")
}

/** Müşterinin "Teslim aldım"ı; tekrar çağrılması zararsız. */
export async function confirmOrderDelivery(orderId: string, deliveryId: string): Promise<DeliveryActionResult> {
  try {
    const deliveries = await gobitData<ShopperDelivery[]>(
      `/store/v1/dtm/orders/${encodeURIComponent(orderId)}/deliveries/${encodeURIComponent(deliveryId)}/confirm`,
      { method: "POST", headers: await getAuthHeaders(), body: {} }
    )
    await afterAction()
    return { success: true, error: null, deliveries }
  } catch (e) {
    return { success: false, error: message(e), deliveries: null }
  }
}

/** Müşterinin "Teslim almadım"ı, açıklamasıyla (en çok 1000 karakter). */
export async function disputeOrderDelivery(
  orderId: string,
  deliveryId: string,
  note: string
): Promise<DeliveryActionResult> {
  const trimmed = note.trim()
  if (Array.from(trimmed).length > 1000) {
    return { success: false, error: "Açıklama en fazla 1000 karakter olabilir.", deliveries: null }
  }
  try {
    const deliveries = await gobitData<ShopperDelivery[]>(
      `/store/v1/dtm/orders/${encodeURIComponent(orderId)}/deliveries/${encodeURIComponent(deliveryId)}/dispute`,
      { method: "POST", headers: await getAuthHeaders(), body: { note: trimmed } }
    )
    await afterAction()
    return { success: true, error: null, deliveries }
  } catch (e) {
    return { success: false, error: message(e), deliveries: null }
  }
}
