// dtm'nin kargo teklifi (/store/v1/dtm/shipping-quote) ve ondan türetilen
// "ücretsiz kargoya X kaldı" hedefi. Saf: sunucu ve istemci aynı hesabı kullanır.

export type ShippingQuoteSeller = {
  /** Sahipsiz satırlar için null (ev satıcısı yoksa). */
  seller_id: string | null
  /** Mağazanın adresi ve adı; sahipsiz satırda gelmez. */
  seller_handle?: string
  seller_name?: string
  desi: number
  /** O satıcının satırlarının unit_price × adet toplamı (kuruş). */
  subtotal: number
  raw_fee: number
  fee: number
  free: boolean
  /** Kuruş; 0 her zaman ücretsiz, null hiç ücretsiz değil. Mağaza teslimatında mağazanın teslimat eşiği. */
  free_shipping_threshold: number | null
  /**
   * Grubun nasıl gittiği: "cargo" desi tarifesiyle platform kargosu, "seller"
   * mağazanın kendi aracıyla, province'e o ilin ücretiyle (eski arka uç
   * göndermezse kargo sayılır).
   */
  mode?: "cargo" | "seller"
  /** Mağaza teslimatında sepet adresinin ili; adres yoksa gelmez. */
  province?: string
  lead_days?: number
  /** Mağaza bu ile gitmiyor ya da teslimatı kapalı: sepet teslim edilemez. */
  unserved?: boolean
  /** Mağaza teslimatı fiyatlanamadı, sepetin adresi (ili) yok. */
  needs_address?: boolean
}

export type ShippingQuote = {
  currency_code: string
  /** Sepetin şimdiki hâliyle kargo bedeli (kuruş). */
  amount: number
  free: boolean
  sellers: ShippingQuoteSeller[]
  /** Seçili teslimatın şu an aldığı bedel (seçim yoksa 0). */
  shipping_total: number
  /** Teslimat seçili ve bedeli teklife uymuyor. */
  stale: boolean
  /** Bir mağaza teslimatı sepetin iline gitmiyor ya da adres yok: teslimat seçeneği sunulmaz. */
  blocked?: boolean
}

export type FreeShippingTarget = {
  seller_id: string | null
  /** Mağaza sayfasına bağlantı için (/satici/{handle}); sahipsiz satırda yok. */
  seller_handle?: string
  seller_name?: string
  /** Eşik (kuruş). */
  target_amount: number
  /** Satıcının sepetteki tutarı (kuruş). */
  current_amount: number
  target_reached: boolean
  /** Eşiğe kalan (kuruş); ulaşıldıysa 0. */
  target_remaining: number
  /** İlerleme yüzdesi, 0–100. */
  remaining_percentage: number
  /** Eşiğe ulaşınca kalkacak kargo bedeli (kuruş). */
  saving: number
  /** "seller": eşik mağazanın kendi teslimatının ("ücretsiz teslimat"), kargonun değil. */
  mode: "cargo" | "seller"
}

/**
 * Bir satıcı grubunun ücretsiz kargo hedefi; eşiği yoksa (null ya da 0) yok.
 * Teslim edilemeyen ya da adres bekleyen mağaza teslimatının da yok: ücreti
 * bilinmiyor, "ücretsiz kargo açıldı" demek yanıltır.
 */
export function freeShippingTarget(s: ShippingQuoteSeller): FreeShippingTarget | null {
  const threshold = s.free_shipping_threshold
  if (threshold === null || threshold === undefined || threshold <= 0) return null
  if (s.unserved || s.needs_address) return null
  const reached = s.subtotal >= threshold

  return {
    seller_id: s.seller_id,
    seller_handle: s.seller_handle || undefined,
    seller_name: s.seller_name || undefined,
    target_amount: threshold,
    current_amount: s.subtotal,
    target_reached: reached,
    target_remaining: reached ? 0 : threshold - s.subtotal,
    remaining_percentage: Math.min(100, Math.max(0, (s.subtotal / threshold) * 100)),
    saving: reached ? 0 : s.raw_fee,
    mode: s.mode === "seller" ? "seller" : "cargo",
  }
}

/**
 * Gösterilecek tek hedef: eşiğe henüz ulaşmamış, kargo ödenen satıcılar
 * arasında eşiğe en yakın olanı. Hepsi ulaşmışsa (ve en az birinin eşiği
 * varsa) ulaşılmış bir hedef döner; hiç eşik yoksa null.
 */
export function pickFreeShippingTarget(quote: ShippingQuote | null | undefined): FreeShippingTarget | null {
  if (!quote) return null
  const targets = quote.sellers.map(freeShippingTarget).filter((t): t is FreeShippingTarget => t !== null)
  if (!targets.length) return null
  const open = targets.filter((t) => !t.target_reached && t.saving > 0)
  if (open.length) return open.reduce((a, b) => (b.target_remaining < a.target_remaining ? b : a))

  return targets.find((t) => t.target_reached) ?? null
}

/** Hedefin adı: mağaza teslimatında "teslimat", platform kargosunda "kargo". */
export const freeShippingNoun = (t: Pick<FreeShippingTarget, "mode">) => (t.mode === "seller" ? "teslimat" : "kargo")
