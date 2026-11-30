"use server"

import { gobitData } from "@lib/gobit/client"
import { AGREEMENTS_LOAD_FAILED_MESSAGE, type Agreement } from "@lib/util/agreements"
import { getAuthHeaders, getCartId, getOrderHeaders } from "./cookies"

// dtm'nin mesafeli satış belgeleri: sepet için düzenlenen (ödeme öncesi
// inceleme adımı) ve siparişte saklanan kabul edilmiş kopyalar (sipariş
// sayfaları). Kabulün kaydı ödemeyi açan eylemdedir (lib/data/cart.ts).

/**
 * Sepetin şimdiki hâline göre düzenlenmiş iki belge. Misafirde sepet kimliği
 * erişimin kendisidir; oturum varsa çerezi iletilir. Okunamazsa hata metni.
 */
export async function getCartAgreements(): Promise<
  { agreements: Agreement[]; error?: undefined } | { agreements?: undefined; error: string }
> {
  // Yalnız çerezdeki sepet: istemcinin verdiği bir kimlikle başka sepet okunmaz.
  const id = await getCartId()
  if (!id) return { error: "Sepet bulunamadı." }
  try {
    const agreements = await gobitData<Agreement[]>(`/store/v1/dtm/carts/${encodeURIComponent(id)}/agreements`, {
      headers: await getAuthHeaders(),
      cache: "no-store",
      fresh: true,
    })

    return { agreements: Array.isArray(agreements) ? agreements : [] }
  } catch {
    return { error: AGREEMENTS_LOAD_FAILED_MESSAGE }
  }
}

/**
 * Siparişin saklanan (kabul edilmiş) belgeleri; siparişi okuyabilen (oturumdaki
 * sahibi ya da siparişin jetonunu taşıyan) için. Okunamazsa boş liste.
 */
export async function listOrderAgreements(orderId: string, token?: string): Promise<Agreement[]> {
  try {
    const out = await gobitData<Agreement[]>(`/store/v1/dtm/orders/${encodeURIComponent(orderId)}/agreements`, {
      headers: await getOrderHeaders(orderId, token),
      cache: "no-store",
    })

    return Array.isArray(out) ? out : []
  } catch {
    return []
  }
}
