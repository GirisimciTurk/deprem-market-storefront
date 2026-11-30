// Pazarlamacı referans kodu (dtm marketers.go / pazarlamaci.go): biçimi ve
// tarayıcıda tutulduğu çerez. Saf işlevler: middleware (Edge), sunucu veri
// katmanı ve istemci bileşenleri birlikte kullanır.
//
// Akış: herhangi bir vitrin sayfası ?ref=KOD ile açılınca middleware kodu
// katlayıp dt_ref çerezine yazar (30 gün; son gelen kod geçerli, arka uç ilk
// bağlantıyı korur). Sepet açılırken kod sepetin metadata'sına (marketer_ref)
// yazılır; oturum açık müşteri için hesap sayfası ya da giriş, kodu
// /store/v1/dtm/marketer-referral'a bir kez gönderip çerezi siler. Satıcı
// başvuru formları kodu adresten, yoksa bu çerezden doldurur.

export const REF_COOKIE = "dt_ref"
export const REF_COOKIE_MAX_AGE = 60 * 60 * 24 * 30

const PATTERN = /^[A-Z0-9-]{3,20}$/

export const foldRefCode = (s: string) => s.trim().toLocaleUpperCase("en-US")
export const isRefCode = (s: string) => PATTERN.test(foldRefCode(s))

/** Geçerli biçimdeyse katlanmış kod, değilse null. */
export function validRefCode(raw: string | null | undefined): string | null {
  if (typeof raw !== "string") return null
  const code = foldRefCode(raw)
  return PATTERN.test(code) ? code : null
}

/** document.cookie biçimindeki dizgeden dt_ref'in geçerli kodu. */
export function refCodeFromCookies(cookieString: string | null | undefined): string | null {
  for (const part of (cookieString ?? "").split(";")) {
    const eq = part.indexOf("=")
    if (eq < 0 || part.slice(0, eq).trim() !== REF_COOKIE) continue
    try {
      return validRefCode(decodeURIComponent(part.slice(eq + 1)))
    } catch {
      return null
    }
  }
  return null
}

/** Çerezin seçenekleri: istemci (başvuru formu) okuyabilsin diye httpOnly değil; kod gizli bir şey değil. */
export const refCookieOptions = () => ({
  maxAge: REF_COOKIE_MAX_AGE,
  path: "/",
  sameSite: "lax" as const,
  httpOnly: false,
  secure: process.env.NODE_ENV === "production",
})
