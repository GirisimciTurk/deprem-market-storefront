// Türkiye telefon numarası: cep (5xx) ya da sabit hat (2xx, 3xx, 4xx alan
// kodları, 850). Kabul edilen yazımlar: "0555 123 45 67", "+90 555 123 45 67",
// "90 555 …", "5551234567", "(0212) 123 45 67". Tek biçime çevrilir:
// "+90" + 10 hane ("+905551234567"); kayıt (signup) da bu biçimi yazar.

const NATIONAL = /^(5\d{9}|[234]\d{9}|850\d{7})$/

/** Numarayı "+90XXXXXXXXXX" biçimine çevirir; Türkiye numarası değilse null. */
export function normalizeTrPhone(raw?: string | null): string | null {
  const compact = (raw ?? "").trim().replace(/[\s()\-./]/g, "")
  if (!compact || !/^\+?\d+$/.test(compact)) return null
  const plus = compact.startsWith("+")
  let d = plus ? compact.slice(1) : compact

  if (d.startsWith("0090")) d = d.slice(4)
  else if (plus) {
    // "+" ile yazılmışsa ülke kodu 90 olmalı.
    if (!d.startsWith("90")) return null
    d = d.slice(2)
  } else if (d.length === 12 && d.startsWith("90")) d = d.slice(2)
  else if (d.length === 11 && d.startsWith("0")) d = d.slice(1)

  return NATIONAL.test(d) ? `+90${d}` : null
}

/** Cep telefonu mu (normalize edilmiş ya da ham numara). */
export const isTrMobile = (raw?: string | null): boolean => normalizeTrPhone(raw)?.startsWith("+905") ?? false

export const PHONE_REQUIRED = "Telefon numarası gerekli."
export const PHONE_INVALID = "Geçerli bir telefon numarası girin (ör. 0555 123 45 67)."

/** Formun telefon alanı için hata metni; geçerliyse null. */
export function phoneError(raw?: string | null): string | null {
  if (!(raw ?? "").trim()) return PHONE_REQUIRED

  return normalizeTrPhone(raw) ? null : PHONE_INVALID
}

/** "+905551234567" → "0555 123 45 67" (gösterim); çevrilemezse olduğu gibi. */
export function formatTrPhone(raw?: string | null): string {
  const n = normalizeTrPhone(raw)
  if (!n) return (raw ?? "").trim()
  const d = n.slice(3)

  return `0${d.slice(0, 3)} ${d.slice(3, 6)} ${d.slice(6, 8)} ${d.slice(8)}`
}

/** Tarayıcı doğrulaması için gevşek desen (asıl doğrulama phoneError'da). */
export const PHONE_INPUT_PATTERN = "^[+0-9()\\-. ]{10,20}$"
