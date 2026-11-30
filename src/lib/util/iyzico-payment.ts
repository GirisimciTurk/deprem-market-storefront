// iyzico ödemesinin vitrin kuralları: ödeme açılırken gelen hatanın
// alışverişçiye gösterilecek metni ve ödeme dönüşü sayfasının (/odeme/sonuc)
// kararları. Saf işlevler; sunucu eylemleri (lib/data/cart.ts) ve sonuç
// sayfası bunları kullanır.

/** iyzico'nun sağlayıcı kimliği (gobit: payment_provider_id). */
export const IYZICO = "iyzico"

/**
 * iyzico ödeme sayfası (token) 30 dakika yaşar; gobit son 5 dakikasında
 * sayfayı yeniden vermez. Vitrin, çerezdeki sayfayı ancak bu süreden genç
 * ise yeniden gösterir; daha eskisi geri çekilip yenisi açılır.
 */
export const IYZICO_PAGE_REUSE_MS = 20 * 60 * 1000

/** Çerezde tutulan açık ödemenin bu kurala gereken kısmı. */
type KeptPayment = {
  cartId: string
  providerId: string
  total: number
  openedAt?: number
  data?: Record<string, unknown>
}

/** Çerezdeki açık ödeme bu sepet ve toplam için yeniden gösterilebilir mi? */
export function reusablePayment(
  kept: KeptPayment | undefined | null,
  cart: { id: string; total: number },
  now = Date.now()
): boolean {
  if (!kept || kept.cartId !== cart.id || kept.providerId !== IYZICO || kept.total !== cart.total) return false
  if (typeof kept.data?.payment_page_url !== "string" || !kept.data.payment_page_url) return false

  return typeof kept.openedAt === "number" && now - kept.openedAt >= 0 && now - kept.openedAt < IYZICO_PAGE_REUSE_MS
}

/** Ödeme sayfası açılamadığında genel metin. */
export const PAYMENT_OPEN_FAILED =
  "Ödeme sayfası şu an açılamadı. Lütfen biraz sonra tekrar deneyin; sorun sürerse bizimle iletişime geçin."

/** Ödeme açılırken sepetin toplamı/içeriği değişmişti. */
export const PAYMENT_CART_CHANGED =
  "Sepetiniz ödeme açılırken değişti. Lütfen sayfayı yenileyip tutarı kontrol ederek tekrar deneyin."

const cartChangedCodes = new Set([
  "checkout_workflow_total_mismatch",
  "checkout_workflow_cart_changed",
  "iyzico_amount_mismatch",
  "iyzico_session_taken",
])

// gobit'in kendi hata metinleri İngilizcedir; depremtek'in pazaryeri kuralları
// (ör. "<Mağaza> mağazasının ödeme hesabı henüz tamamlanmadı; …") Türkçe
// yazılır ve alışverişçiye olduğu gibi gösterilir.
const turkish = /[çğıöşüÇĞİÖŞÜ]/

/**
 * Ödeme oturumu açılırken gobit'in verdiği hatanın gösterilecek metni.
 * Türkçe yazılmış bir ret (409/422/400) olduğu gibi gösterilir; sepet
 * değişikliği ve diğer her şey sabit Türkçe metne çevrilir (İngilizce iç
 * ayrıntı gösterilmez).
 */
export function paymentOpenErrorMessage(e: { status?: number; code?: string; message?: string }): string {
  if (e.code && cartChangedCodes.has(e.code)) return PAYMENT_CART_CHANGED
  const status = e.status ?? 0
  const message = (e.message ?? "").trim()
  if (status >= 400 && status < 500 && message && turkish.test(message)) return message

  return PAYMENT_OPEN_FAILED
}

/** Ödeme sayfasının adresi yalnız http(s) olabilir (tarayıcı oraya gönderilir). */
export function safePaymentPageUrl(raw: unknown): string | null {
  if (typeof raw !== "string" || !raw) return null
  try {
    const u = new URL(raw)
    return u.protocol === "https:" || u.protocol === "http:" ? u.toString() : null
  } catch {
    return null
  }
}

// --- Ödeme dönüşü (/odeme/sonuc) ---------------------------------------------------

/**
 * gobit'in iyzico dönüşünde verdiği durum (?status=). "fail" (yapılandırmadaki
 * taban adres) ve "failed" aynıdır; tanınmayan değer "unknown"dur.
 */
export type ReturnStatus = "success" | "pending" | "failed" | "unknown"

export function returnStatusOf(raw?: string | null): ReturnStatus {
  switch ((raw ?? "").trim().toLowerCase()) {
    case "success":
      return "success"
    case "pending":
      return "pending"
    case "failed":
    case "fail":
      return "failed"
    default:
      return "unknown"
  }
}

/** Sepeti tamamlama denemesinin sonucu (lib/gobit/cart.ts PaymentOutcome ile aynı biçim). */
export type CompletionOutcome =
  | { order: { order_id: string } }
  | { wait: number }
  | { refused: "declined" | "gone" | "other"; message?: string }

/**
 * Sonuç sayfasının bir sonraki adımı:
 * - order: sipariş bulundu, onay sayfasına gidilir (başarı YALNIZ burada söylenir);
 * - retry: biraz sonra yeniden tamamlanmaya çalışılır;
 * - verifying: ödeme hâlâ doğrulanıyor, Siparişlerim'e yönlendirilir;
 * - failed: ödeme alınamadı, sepet korunuyor, ödeme adımına dönülebilir;
 * - maybe_paid: sepet/ödeme kaydı yok ama sipariş de bulunamadı; ikinci bir
 *   ödeme ÖNERİLMEZ, siparişler ve e-posta kontrol edilir.
 */
export type ResultStep =
  | { kind: "order"; orderId: string }
  | { kind: "retry"; afterMs: number }
  | { kind: "verifying" }
  | { kind: "failed" }
  | { kind: "maybe_paid" }

/** Başarı/beklemede dönüşte kaç kez denenir (yaklaşık yarım dakika). */
export const RESULT_MAX_ATTEMPTS = 8

/**
 * Bir tamamlama denemesinin sonucundan sonraki adım. attempt 0'dan sayılır.
 *
 * Kurallar: sipariş yalnız gobit siparişi verdiyse "bulundu" sayılır.
 * iyzico ödemeyi reddettiyse (status=failed) ya da gobit ödemeyi reddedilmiş
 * saydıysa sepet korunur. Ödeme başarılı/beklemede dönüp sepet ya da açık
 * ödeme kaydı kaybolduysa ödeme alınmış olabilir: yeniden ödeme önerilmez.
 */
export function nextResultStep(
  status: ReturnStatus,
  outcome: CompletionOutcome,
  attempt: number,
  maxAttempts = RESULT_MAX_ATTEMPTS
): ResultStep {
  if ("order" in outcome && outcome.order?.order_id) return { kind: "order", orderId: outcome.order.order_id }
  const more = attempt + 1 < maxAttempts

  if ("wait" in outcome) {
    // iyzico reddetti ama gobit henüz duymadı: beklenmez, sepet korunur.
    if (status === "failed") return { kind: "failed" }
    if (more) return { kind: "retry", afterMs: retryDelay(outcome.wait, attempt) }
    return { kind: "verifying" }
  }

  if ("refused" in outcome) {
    if (outcome.refused === "declined") return { kind: "failed" }
    if (status === "failed") return { kind: "failed" }
    if (outcome.refused === "other" && more) return { kind: "retry", afterMs: retryDelay(2, attempt) }
    return { kind: "maybe_paid" }
  }

  return status === "failed" ? { kind: "failed" } : { kind: "maybe_paid" }
}

/** Bekleme: gobit'in Retry-After'ı (saniye), denemeyle artar, 2–8 sn arası. */
export function retryDelay(waitSeconds: number, attempt: number): number {
  const base = Math.max(waitSeconds || 2, 2) * 1000
  return Math.min(base * 1.4 ** Math.min(attempt, 4), 8000)
}
