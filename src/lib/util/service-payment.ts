// Hizmet (keşif ücreti / kapora / bakiye) ödemelerinin vitrin kuralları:
// aşama ve ödeme durumu etiketleri, emanet (iyzico) durumu metni ve ödeme
// dönüşünün (?odeme=…&talep=…&session=…) okunması. Saf işlevler; Hizmet
// Taleplerim bileşenleri kullanır.

export type ServicePhase = "survey" | "deposit" | "balance"

export const SERVICE_PHASES: ServicePhase[] = ["survey", "deposit", "balance"]

export const PHASE_LABEL: Record<ServicePhase, string> = {
  survey: "Keşif Ücreti",
  deposit: "Kapora",
  balance: "Bakiye",
}

export const isServicePhase = (v: unknown): v is ServicePhase =>
  v === "survey" || v === "deposit" || v === "balance"

export type ServicePaymentMethod = "manual" | "iyzico"
export type ServicePaymentStatus = "paid" | "approved" | "refunded"

/** gobit'in ödeme durumu; tanınmayan değer "paid" sayılır (kayıt varsa ödenmiştir). */
export function paymentStatusOf(raw?: string | null): ServicePaymentStatus {
  return raw === "approved" || raw === "refunded" ? raw : "paid"
}

export const paymentMethodOf = (raw?: string | null): ServicePaymentMethod => (raw === "iyzico" ? "iyzico" : "manual")

type Tone = "ok" | "held" | "muted"

/** Bir aşamanın ödeme kaydının müşteriye gösterilen etiketi. */
export function paymentStatusLabel(p: { method: ServicePaymentMethod; status: ServicePaymentStatus }): {
  label: string
  tone: Tone
} {
  if (p.status === "refunded") return { label: "İade edildi", tone: "muted" }
  if (p.method === "iyzico") {
    return p.status === "approved"
      ? { label: "Kartla ödendi · firmaya aktarıldı ✓", tone: "ok" }
      : { label: "Kartla ödendi · iyzico'da güvende", tone: "held" }
  }
  return { label: "Ödendi (manuel kayıt) ✓", tone: "ok" }
}

/** Aşama ödenmiş sayılır mı (iade edilen sayılmaz)? */
export const isPaidStatus = (s: ServicePaymentStatus) => s === "paid" || s === "approved"

export type EscrowStatus =
  | "none"
  | "held"
  | "waiting_window"
  | "releasing"
  | "released"
  | "refunding"
  | "refunded"
  | "failed"

/**
 * Talebin emanet durumunun müşteriye gösterilen açıklaması; kart ödemesi
 * yoksa null. Aktarım hatası ("failed") müşteri için "aktarılıyor"dur.
 */
export function escrowText(status?: string | null, releaseAt?: string | null): string | null {
  switch (status) {
    case "held":
      return "Kartla ödediğiniz tutar iyzico'da güvende tutuluyor; iş tamamlanınca ve iptal/iade süresi dolunca firmaya aktarılır."
    case "waiting_window": {
      const when = fmtDay(releaseAt)
      return when
        ? `İş tamamlandı. İptal/iade süresi ${when} tarihinde dolunca ödeme firmaya aktarılacak.`
        : "İş tamamlandı. İptal/iade süresi dolunca ödeme firmaya aktarılacak."
    }
    case "releasing":
    case "failed":
      return "İptal/iade süresi doldu; ödeme firmaya aktarılıyor."
    case "released":
      return "Ödeme firmaya aktarıldı."
    case "refunding":
      return "Talep iptal edildi; kartla ödediğiniz tutar kartınıza iade ediliyor."
    case "refunded":
      return "Talep iptal edildi; kartla ödediğiniz tutar kartınıza iade edildi."
    default:
      return null
  }
}

const fmtDay = (d?: string | null) => {
  if (!d) return ""
  const t = new Date(d)
  if (Number.isNaN(t.getTime())) return ""
  return t.toLocaleDateString("tr-TR", { day: "numeric", month: "long", year: "numeric" })
}

/** Emanet notu: ödeme kartla alınır, iş bitip iptal süresi dolana kadar iyzico'da tutulur. */
export const ESCROW_NOTE =
  "Kartla yaptığınız ödeme, lisanslı ödeme kuruluşu iyzico tarafından güvende tutulur; iş tamamlanıp iptal/iade süresi dolduğunda firmaya aktarılır. İş iptal edilirse tutar kartınıza iade edilir."

// --- Ödeme dönüşü ---------------------------------------------------------------

export type ServicePaymentOutcome = "success" | "pending" | "failed"

export type ServicePaymentReturn = { status: ServicePaymentOutcome | "unknown"; talep: string; session: string }

/** Hizmet Taleplerim'e iyzico dönüşü: talep ve oturum yoksa null. */
export function servicePaymentReturnOf(params: URLSearchParams): ServicePaymentReturn | null {
  const talep = (params.get("talep") ?? "").trim()
  const session = (params.get("session") ?? "").trim()
  if (!talep || !session) return null
  const raw = (params.get("odeme") ?? "").trim().toLowerCase()
  const status = raw === "success" || raw === "pending" ? raw : raw === "failed" || raw === "fail" ? "failed" : "unknown"

  return { status, talep, session }
}

/** Doğrulamanın sonucu; doğrulama hiç yapılamadıysa dönüşteki duruma göre. */
export function outcomeOf(
  verified: ServicePaymentOutcome | null,
  returned: ServicePaymentReturn["status"]
): ServicePaymentOutcome {
  if (verified) return verified
  return returned === "failed" ? "failed" : "pending"
}

export const RETURN_BANNER: Record<ServicePaymentOutcome, { title: string; text: string }> = {
  success: {
    title: "Ödemeniz alındı",
    text: "Kartla ödemeniz başarıyla alındı. Tutar iyzico'da güvende tutulur; iş tamamlanıp iptal/iade süresi dolduğunda firmaya aktarılır.",
  },
  pending: {
    title: "Ödemeniz doğrulanıyor",
    text: "Ödemeniz iyzico tarafından doğrulanıyor; bu birkaç dakika sürebilir. Lütfen yeniden ödeme yapmayın, durumu birazdan bu sayfadan kontrol edebilirsiniz.",
  },
  failed: {
    title: "Ödeme tamamlanamadı",
    text: "Ödemeniz alınamadı veya iptal edildi. Aşağıdan tekrar deneyebilirsiniz.",
  },
}
