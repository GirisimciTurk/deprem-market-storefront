// Çerez onayı: ziyaretçinin analitik çerezlere verdiği karar tarayıcıda
// (localStorage) tutulur. Google Analytics yalnızca karar "accepted" ise
// yüklenir; karar yoksa ya da "declined" ise hiçbir izleme betiği eklenmez.
// İşlevler saf/test edilebilir: depolama erişimi hata verebilir (gizli
// pencere, engellenmiş site verisi), o durumda "karar yok" sayılır.

/** Kararın saklandığı anahtar (banner, ContactDock, PushPrompt aynı anahtarı okur). */
export const CONSENT_STORAGE_KEY = "_deprem_market_cookie_consent"

/** Karar verildi/değişti: { detail: ConsentChoice } ile yayınlanır. */
export const CONSENT_RESOLVED_EVENT = "cookie-consent-resolved"

/** Çerez tercihleri penceresini yeniden aç (footer "Çerez tercihleri"). */
export const CONSENT_OPEN_EVENT = "open-cookie-settings"

export type ConsentChoice = "accepted" | "declined"

type ReadableStorage = Pick<Storage, "getItem">
type WritableStorage = Pick<Storage, "setItem">

/** Saklanan değeri karara çevirir; bilinmeyen/boş değer "karar yok" (null). */
export function parseConsent(value: string | null | undefined): ConsentChoice | null {
  if (value === "accepted" || value === "declined") return value

  return null
}

/** Depodan kararı okur; depo erişilemezse null (banner yeniden gösterilir, izleme yok). */
export function readConsent(storage: ReadableStorage | null | undefined): ConsentChoice | null {
  if (!storage) return null
  try {
    return parseConsent(storage.getItem(CONSENT_STORAGE_KEY))
  } catch {
    return null
  }
}

/** Kararı yazar; yazılamazsa false (karar yalnız bu sayfa için geçerli kalır). */
export function writeConsent(storage: WritableStorage | null | undefined, choice: ConsentChoice): boolean {
  if (!storage) return false
  try {
    storage.setItem(CONSENT_STORAGE_KEY, choice)
    return true
  } catch {
    return false
  }
}

/** Analitik (GA) yalnız açık onayla çalışır. */
export const analyticsAllowed = (choice: ConsentChoice | null): boolean => choice === "accepted"

/**
 * Google Analytics'in bıraktığı çerezlerin adları (_ga, _ga_<ID>, _gid, _gat…).
 * Onay geri çekildiğinde silinir.
 */
export function analyticsCookieNames(cookieHeader: string): string[] {
  return cookieHeader
    .split(";")
    .map((part) => part.split("=")[0]?.trim() ?? "")
    .filter((name) => name === "_ga" || name.startsWith("_ga_") || name === "_gid" || name.startsWith("_gat"))
}
