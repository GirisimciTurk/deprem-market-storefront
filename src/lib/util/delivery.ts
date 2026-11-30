// Mağaza teslimatı (dtm teslimat.go): bazı mağazalar ürünlerini platform
// kargosuyla değil kendi araçlarıyla, il başına ücretle teslim eder. Buradaki
// tipler dtm'nin vitrin yanıtlarıdır, işlevler saf: sunucu ve istemci aynı
// metni üretir. Tutarlar kuruş.

import type { ShippingQuote, ShippingQuoteSeller } from "./free-shipping"

export type DeliveryMode = "cargo" | "seller"

/** Bir ile teslimat ücreti; province il adıdır ("Ankara", "İstanbul"). */
export type DeliveryFee = { province: string; fee: number }

/** GET /store/v1/dtm/products/{id}/delivery: ürünün nasıl teslim edildiği. */
export type ProductDelivery = {
  mode: DeliveryMode
  seller_name?: string
  /** Mağaza teslimatı açık mı (kargo ürününde anlamsız). */
  active: boolean
  lead_days?: number
  /** Kuruş; bu tutar ve üzeri ücretsiz, null hiç ücretsiz değil. */
  free_threshold: number | null
  /** Plaka sırasında; kargo ürününde ve teslimat kapalıyken boş. */
  fees: DeliveryFee[]
}

export type ShopperDeliveryStatus = "pending" | "shipped" | "delivered" | "canceled" | "canceling"

/** GET /store/v1/dtm/orders/{order_id}/deliveries: mağaza teslimatlı bir alt sipariş. */
export type ShopperDelivery = {
  id: string
  seller_name: string
  province: string
  status: ShopperDeliveryStatus
  shipped_at: string | null
  claimed_at: string | null
  delivered_at: string | null
  disputed_at: string | null
  /** İtiraz edilmezse teslim alınmış sayılacağı an. */
  confirm_by: string | null
}

const BACK_VOWELS = "aıou"
const FRONT_VOWELS = "eiöü"

/**
 * Türkçe yönelme hâli eki, kesme işaretiyle: "Ankara'ya", "İzmir'e",
 * "İstanbul'a", "Rize'ye". Son ünlüye göre a/e; ünlüyle bitiyorsa kaynaştırma y.
 */
export function toDative(name: string): string {
  const word = name.trim()
  if (!word) return word
  const lower = word.toLocaleLowerCase("tr-TR")
  let vowel = ""
  for (let i = lower.length - 1; i >= 0; i--) {
    if (BACK_VOWELS.includes(lower[i]) || FRONT_VOWELS.includes(lower[i])) {
      vowel = lower[i]
      break
    }
  }
  const suffix = FRONT_VOWELS.includes(vowel) ? "e" : "a"
  const last = lower[lower.length - 1]
  const buffer = BACK_VOWELS.includes(last) || FRONT_VOWELS.includes(last) ? "y" : ""

  return `${word}'${buffer}${suffix}`
}

/** Ürün sayfasının il listesi: ilk `limit` il gösterilir, kalanı "tüm iller"de açılır. */
export function splitFees(fees: DeliveryFee[], limit = 4): { shown: DeliveryFee[]; rest: DeliveryFee[] } {
  if (fees.length <= limit + 1) return { shown: fees, rest: [] }

  return { shown: fees.slice(0, limit), rest: fees.slice(limit) }
}

export const isSellerDelivery = (s: Pick<ShippingQuoteSeller, "mode">) => s.mode === "seller"

/** Teklifteki bir satıcı grubunun teslimat satırı adı. */
export function deliveryLineLabel(s: Pick<ShippingQuoteSeller, "mode" | "province">): string {
  if (!isSellerDelivery(s)) return "Kargo"

  return s.province ? `Mağaza teslimatı (${s.province})` : "Mağaza teslimatı"
}

export type DeliveryProblem = {
  seller_id: string | null
  seller_name: string
  kind: "unserved" | "needs_address"
  message: string
}

/** Teklifin teslim edilemeyen (ya da adres bekleyen) satıcı grupları, açıklamalarıyla. */
export function deliveryProblems(quote: ShippingQuote | null | undefined): DeliveryProblem[] {
  if (!quote) return []

  return quote.sellers.flatMap((s): DeliveryProblem[] => {
    const name = s.seller_name || "Mağaza"
    if (s.unserved) {
      return [
        {
          seller_id: s.seller_id,
          seller_name: name,
          kind: "unserved",
          message: s.province
            ? `${name} bu ürünleri ${toDative(s.province)} teslim etmiyor`
            : `${name} şu anda teslimat yapmıyor`,
        },
      ]
    }
    if (s.needs_address) {
      return [
        {
          seller_id: s.seller_id,
          seller_name: name,
          kind: "needs_address",
          message: "Teslimat ücreti adres girilince hesaplanır",
        },
      ]
    }
    return []
  })
}

/** Sepet bu hâliyle teslim edilemez: bir mağaza adresin iline gitmiyor ya da adres yok. */
export function isQuoteBlocked(quote: ShippingQuote | null | undefined): boolean {
  if (!quote) return false

  return !!quote.blocked || quote.sellers.some((s) => s.unserved || s.needs_address)
}

/** Teslim edilemeyen satıcı var mı (adres bekleyen sayılmaz: adres girince düzelir). */
export const hasUnserved = (quote: ShippingQuote | null | undefined) =>
  !!quote?.sellers.some((s) => s.unserved)

export type ShopperDeliveryState = "pending" | "shipped" | "claimed" | "disputed" | "delivered" | "canceled"

/** Müşterinin göreceği durum: teslim alındı > itiraz > mağaza bildirdi > yolda. */
export function shopperDeliveryState(d: ShopperDelivery): ShopperDeliveryState {
  if (d.status === "delivered" || d.delivered_at) return "delivered"
  if (d.status === "canceled" || d.status === "canceling") return "canceled"
  if (d.disputed_at) return "disputed"
  if (d.claimed_at) return "claimed"
  if (d.status === "shipped") return "shipped"

  return "pending"
}

export const SHOPPER_DELIVERY_LABELS: Record<ShopperDeliveryState, string> = {
  pending: "Hazırlanıyor",
  shipped: "Yolda",
  claimed: "Teslim edildi bildirildi",
  disputed: "İtiraz edildi",
  delivered: "Teslim alındı",
  canceled: "İptal edildi",
}

/** "3 Aralık 2026 14:30" (Türkiye saati; sunucu ve tarayıcı aynı metni üretir). */
export function formatDeliveryDeadline(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  const date = d.toLocaleDateString("tr-TR", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Europe/Istanbul",
  })
  const time = d.toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Istanbul" })

  return `${date} ${time}`
}

/** Kargo ürünlerinin teslimat cümlesi: tarih ya da süre vaadi içermez. */
export const CARGO_DELIVERY_TEXT =
  "Satıcı tarafından hazırlanıp kargoya verilir; kargo takip bilgisi e-postayla iletilir."

export type DeliveryNotice =
  | { kind: "cargo"; text: string; leadLine: string | null }
  | { kind: "seller"; active: boolean; seller: string; leadLine: string | null }

const positiveDays = (v: unknown): number | null => {
  const n = typeof v === "string" ? Number(v.trim()) : typeof v === "number" ? v : NaN

  return Number.isInteger(n) && n > 0 && n < 100 ? n : null
}

/**
 * Ürün sayfasında gösterilecek teslimat bilgisi; yalnız gerçek veriden:
 * - stokta olmayan üründe hiçbir teslimat vaadi yok (null),
 * - mağaza teslimatında satıcının girdiği teslim süresi (lead_days),
 * - kargo ürününde (ya da teslim şekli okunamazsa) tarih vermeyen genel cümle;
 *   satıcı ürüne kargoya veriliş süresi girdiyse (metadata.delivery_days) o da.
 */
export function productDeliveryNotice({
  delivery,
  inStock,
  cargoLeadDays,
}: {
  delivery: Pick<ProductDelivery, "mode" | "active" | "seller_name" | "lead_days"> | null | undefined
  inStock: boolean
  cargoLeadDays?: unknown
}): DeliveryNotice | null {
  if (!inStock) return null

  if (delivery?.mode === "seller") {
    const days = positiveDays(delivery.lead_days)
    return {
      kind: "seller",
      active: !!delivery.active,
      seller: delivery.seller_name?.trim() || "Mağaza",
      leadLine: delivery.active && days ? `Satıcının belirttiği teslim süresi: ${days} gün` : null,
    }
  }

  const days = positiveDays(cargoLeadDays)
  return {
    kind: "cargo",
    text: CARGO_DELIVERY_TEXT,
    leadLine: days ? `Satıcının belirttiği kargoya veriliş süresi: ${days} gün` : null,
  }
}

type StockVariant = {
  manage_inventory?: boolean | null
  allow_backorder?: boolean | null
  inventory_quantity?: number | null
}

/** Ürünün satın alınabilir (stokta ya da stok takibi dışı) bir varyantı var mı. */
export function hasPurchasableVariant(variants: StockVariant[] | null | undefined): boolean {
  return (variants ?? []).some(
    (v) => v.manage_inventory === false || !!v.allow_backorder || (v.inventory_quantity ?? 0) > 0
  )
}
