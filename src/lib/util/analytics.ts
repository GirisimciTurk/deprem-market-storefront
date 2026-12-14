import { sendTrack } from "@lib/data/track"
import { analyticsAllowed, readConsent } from "@lib/util/cookie-consent"


/**
 * İstemci-tarafı davranış izleme (fire-and-forget). Olaylar bir sunucu eylemi
 * üzerinden gobit'e (`POST /store/v1/dtm/track`) gider.
 *
 * - `session_id`: ilk ziyarette üretilip localStorage'da saklanan anonim kimlik;
 *   giriş öncesi/sonrası davranışı birleştirir. customer_id'yi backend, giriş
 *   yapmış müşteride auth bağlamından kendisi ekler (istemci göndermez).
 * - `value` minor (kuruş) cinsindendir.
 * - Hata kullanıcıyı ASLA etkilemez (sessiz yutulur).
 * - Yalnız ziyaretçi analitik çerezlere ONAY verdiyse çalışır (Çerez
 *   Politikası: analiz amaçlı izleme açık rızaya bağlıdır); onay yoksa ne
 *   oturum kimliği üretilir ne olay gönderilir.
 */
const SESSION_KEY = "dm_session_id"

export function getSessionId(): string {
  if (typeof window === "undefined") return ""
  try {
    let id = localStorage.getItem(SESSION_KEY)
    if (!id) {
      id =
        (typeof crypto !== "undefined" && crypto.randomUUID && crypto.randomUUID()) ||
        `s_${Date.now()}_${Math.random().toString(36).slice(2)}`
      localStorage.setItem(SESSION_KEY, id)
    }
    return id
  } catch {
    return ""
  }
}

export type TrackEventType =
  | "product_view"
  | "search"
  | "add_to_cart"
  | "remove_from_cart"
  | "checkout_start"

export type TrackPayload = {
  product_id?: string | null
  variant_id?: string | null
  search_query?: string | null
  results_count?: number | null
  value?: number | null
  quantity?: number | null
  currency_code?: string | null
}

export function track(type: TrackEventType, payload: TrackPayload = {}): void {
  if (typeof window === "undefined") return
  let consent = null
  try {
    consent = readConsent(window.localStorage)
  } catch {
    consent = null
  }
  if (!analyticsAllowed(consent)) return
  const session_id = getSessionId()
  if (!session_id) return
  void sendTrack({ type, session_id, ...payload }).catch(() => {})
}
