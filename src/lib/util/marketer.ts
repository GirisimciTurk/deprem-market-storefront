// Pazarlamacı paneli ve kurumsal referans kartı için saf yardımcılar: etiketler,
// huni adımları, kademe ilerlemesi, Türkçe tarih ekleri, hata iletileri ve
// ekstre (CSV) yönlendirmesi. Tutarlar kuruş, oranlar baz puan (dtm pazarlamaci.go).

export type FunnelStage =
  | "applied"
  | "rejected"
  | "approved"
  | "payment_ready"
  | "product_listed"
  | "first_sale"
  | "active"

/** Huninin sıralı adımları (reddedilen dışında). */
export const FUNNEL_STEPS: readonly Exclude<FunnelStage, "rejected">[] = [
  "applied",
  "approved",
  "payment_ready",
  "product_listed",
  "first_sale",
  "active",
]

const STAGE_LABELS: Record<FunnelStage, string> = {
  applied: "Başvurdu",
  rejected: "Reddedildi",
  approved: "Onaylandı",
  payment_ready: "Ödeme hesabı hazır",
  product_listed: "Ürün yükledi",
  first_sale: "İlk satışı yaptı",
  active: "Aktif satıyor",
}

export const stageLabel = (stage: string) => STAGE_LABELS[stage as FunnelStage] ?? stage

/** Adımın sırası (1…6); reddedilen ya da bilinmeyen 0. */
export function stageStep(stage: string): number {
  return FUNNEL_STEPS.indexOf(stage as (typeof FUNNEL_STEPS)[number]) + 1
}

/** Ürün yükleyip ödeme hesabı (iyzico alt üye) olmayan mağaza satış yapamaz. */
export function paymentMissing(stage: string, paymentReady: boolean): boolean {
  return !paymentReady && stageStep(stage) >= stageStep("product_listed")
}

/** Pazarlamacının o mağaza için bir sonraki işi; yoksa boş. */
export function nextStepHint(stage: string, paymentReady: boolean): string {
  if (paymentMissing(stage, paymentReady)) {
    // Ödeme hesabından önce (ör. PayTR döneminde) satmış mağaza da artık satamaz.
    return stage === "product_listed"
      ? "Ödeme hesabı eksik — satış yapamaz"
      : "Ödeme hesabı eksik — yeni satış yapamaz"
  }
  switch (stage) {
    case "applied":
      return "Başvuru inceleniyor"
    case "approved":
      return "Sıradaki adım: ödeme hesabını tamamlamalı"
    case "payment_ready":
      return "Sıradaki adım: ürün yüklemeli"
    case "product_listed":
      return "Sıradaki adım: ilk satış"
    default:
      return ""
  }
}

const KIND_LABELS: Record<string, string> = {
  seller: "Mağaza payı",
  buyer: "Alıcı payı",
  tier: "Kademe farkı",
  activation: "Prim",
  bonus: "Prim",
}

export const kindLabel = (kind: string) => KIND_LABELS[kind] ?? kind

const SOURCE_LABELS: Record<string, string> = {
  account: "Hesaptan",
  checkout: "Siparişte",
  operator: "depremTek tarafından",
}

export const buyerSourceLabel = (source: string) => SOURCE_LABELS[source] ?? source

// --- kademe --------------------------------------------------------------------------

export type Tier = { min_gmv: number; rate_bps: number }

export type TierProgress =
  | { top: true; gmv: number; rateBps: number }
  | { top: false; gmv: number; rateBps: number; next: Tier; remaining: number; ratio: number }

/**
 * Ayın satış hacminin bir sonraki kademeye ilerlemesi (0…1, eşiğe göre);
 * programda kademe yoksa null.
 */
export function tierProgress(program: {
  tiers: Tier[] | null | undefined
  current_month_gmv: number
  current_tier_rate_bps: number
  next_tier: Tier | null | undefined
}): TierProgress | null {
  if (!program.tiers?.length) return null
  const gmv = Math.max(0, program.current_month_gmv)
  const rateBps = program.current_tier_rate_bps
  const next = program.next_tier
  if (!next) return { top: true, gmv, rateBps }
  const ratio = next.min_gmv > 0 ? Math.min(1, gmv / next.min_gmv) : 1
  return { top: false, gmv, rateBps, next, remaining: Math.max(0, next.min_gmv - gmv), ratio }
}

/** Baz puan → "%2,5". */
export const pct = (bps: number) => "%" + (bps / 100).toLocaleString("tr-TR", { maximumFractionDigits: 2 })

// --- tarihler (Europe/Istanbul) ------------------------------------------------------

export const MONTHS_TR = [
  "Ocak",
  "Şubat",
  "Mart",
  "Nisan",
  "Mayıs",
  "Haziran",
  "Temmuz",
  "Ağustos",
  "Eylül",
  "Ekim",
  "Kasım",
  "Aralık",
]

// Ayın bulunma eki: "12 Aralık'ta", "3 Nisan'da", "5 Eylül'de".
const MONTH_LOCATIVE = ["ta", "ta", "ta", "da", "ta", "da", "da", "ta", "de", "de", "da", "ta"]

const istanbulParts = (iso: string) => {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Europe/Istanbul",
    year: "numeric",
    month: "numeric",
    day: "numeric",
  }).formatToParts(new Date(iso))
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value)
  return { year: get("year"), month: get("month"), day: get("day") }
}

/** "2026-11" → "Kasım 2026". */
export const monthLabel = (m: string) => `${MONTHS_TR[Number(m.slice(5)) - 1] ?? m.slice(5)} ${m.slice(0, 4)}`

/** "12 Aralık 2026" (İstanbul saatiyle). */
export function dayLabel(iso: string): string {
  const { year, month, day } = istanbulParts(iso)
  return `${day} ${MONTHS_TR[month - 1]} ${year}`
}

/** "12 Aralık'ta" (İstanbul saatiyle). */
export function dayLocative(iso: string): string {
  const { month, day } = istanbulParts(iso)
  return `${day} ${MONTHS_TR[month - 1]}'${MONTH_LOCATIVE[month - 1]}`
}

/** Bekleyen kazancın ne zaman kesinleşeceği. */
export function pendingWhen(item: { eligible_at: string | null; stage?: string }): string {
  if (!item.eligible_at) return "Teslimat bekleniyor"
  return `${dayLocative(item.eligible_at)} kesinleşir`
}

/** İstanbul'da bugünün ayı, "YYYY-MM". */
export function istanbulMonth(now: Date = new Date()): string {
  const { year, month } = istanbulParts(now.toISOString())
  return `${year}-${String(month).padStart(2, "0")}`
}

/** Ekstre seçimi için son n ay (yeniden eskiye), verilen aylarla birleşik. */
export function statementMonths(current: string, extra: string[] = [], n = 12): string[] {
  const out = new Set<string>()
  let y = Number(current.slice(0, 4))
  let m = Number(current.slice(5))
  for (let i = 0; i < n; i++) {
    out.add(`${y}-${String(m).padStart(2, "0")}`)
    m -= 1
    if (m === 0) {
      m = 12
      y -= 1
    }
  }
  extra.filter(isStatementMonth).forEach((x) => out.add(x))
  return Array.from(out).sort().reverse()
}

// --- paylaşım ------------------------------------------------------------------------

export const whatsappShareUrl = (text: string) => `https://wa.me/?text=${encodeURIComponent(text)}`

export const sellerInviteText = (url: string) =>
  `depremTek Market'te ücretsiz mağaza açın, deprem hazırlık ürünlerinizi Türkiye geneline satın: ${url}`

export const buyerInviteText = (url: string) =>
  `depremTek Market'e bu bağlantıyla üye olun, deprem hazırlık ürünlerini güvenle alın: ${url}`

// --- kurumsal referans (müşteri) -----------------------------------------------------

/** POST /store/v1/dtm/marketer-referral yanıt durumunun Türkçe iletisi. */
export function referralErrorMessage(status: number): string {
  switch (status) {
    case 401:
      return "Oturumunuz sona ermiş. Lütfen yeniden giriş yapın."
    case 404:
      return "Bu kodla etkin bir pazarlamacı bulunamadı. Kodu kontrol edin."
    case 422:
      return "Kod geçersiz: 3–20 karakter, yalnız harf, rakam ve tire olabilir."
    case 429:
      return "Çok fazla deneme yapıldı. Lütfen biraz sonra tekrar deneyin."
    default:
      return "Kod kaydedilemedi. Lütfen tekrar deneyin."
  }
}

/** Çerezdeki kod gönderildikten sonra çerez silinsin mi: sonuç kesinse (bağlandı, ya da kod geçersiz/bilinmiyor). */
export const referralClaimSettled = (status: number) => (status >= 200 && status < 300) || status === 404 || status === 422

// --- ekstre (CSV) --------------------------------------------------------------------

const MONTH_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/

export const isStatementMonth = (m: string | null | undefined): m is string => !!m && MONTH_PATTERN.test(m)

export const statementCsvHref = (month: string) => `/api/pazarlamaci/ekstre?month=${encodeURIComponent(month)}`

/**
 * Ekstre isteğinin yanıtı: gobit'in CSV'si başlıklarıyla akıtılır; oturum
 * yoksa (ya da düştüyse) giriş sayfasına yönlenir; ay geçersizse 400.
 */
export function statementCsvResponse(
  upstream: Response | null,
  loginPath: string,
  status?: { badMonth?: boolean }
): Response {
  if (status?.badMonth) return text(400, "Geçersiz ay. Biçim: YYYY-AA")
  // Göreli Location: vekilin arkasında iç adres sızmasın.
  if (!upstream || upstream.status === 401)
    return new Response(null, { status: 303, headers: { Location: loginPath, "Cache-Control": "no-store" } })
  if (upstream.status === 422) return text(400, "Geçersiz ay. Biçim: YYYY-AA")
  if (!upstream.ok) return text(502, "Ekstre şu an hazırlanamadı. Lütfen biraz sonra tekrar deneyin.")
  const headers = new Headers({ "Cache-Control": "private, no-store" })
  headers.set("Content-Type", upstream.headers.get("Content-Type") ?? "text/csv; charset=utf-8")
  const disposition = upstream.headers.get("Content-Disposition")
  if (disposition) headers.set("Content-Disposition", disposition)
  return new Response(upstream.body, { status: 200, headers })
}

const text = (status: number, body: string) =>
  new Response(body, { status, headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" } })
