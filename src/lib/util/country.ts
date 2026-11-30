// Ülke kodu: gobit büyük harfle ("TR") döner, vitrin (bölge ülkeleri, formlar,
// URL) küçük harfle ("tr") çalışır. Adresler adaptörde küçültülür;
// karşılaştırmalar yine de büyük/küçük harfe duyarsızdır.

/** "TR", " tr " → "tr"; yoksa "". */
export const normalizeCountryCode = (code?: string | null): string => (code ?? "").trim().toLowerCase()

/** İki ülke kodu aynı mı (büyük/küçük harf önemsiz); boş kod hiçbir şeyle eşleşmez. */
export const sameCountry = (a?: string | null, b?: string | null): boolean => {
  const x = normalizeCountryCode(a)

  return !!x && x === normalizeCountryCode(b)
}

/** Türkiye adresi mi. */
export const isTurkey = (code?: string | null): boolean => normalizeCountryCode(code) === "tr"

/** Adresin ülke kodu küçültülmüş kopyası; adres yoksa undefined. */
export function withNormalizedCountry<T extends { country_code?: string | null }>(
  address: T | null | undefined
): T | undefined {
  if (!address) return undefined
  if (address.country_code === undefined || address.country_code === null) return address

  return { ...address, country_code: normalizeCountryCode(address.country_code) }
}

/**
 * Adres formunun başlangıç ülkesi: adreste ülke varsa o; yoksa bölgede tek ülke
 * varsa (mağaza yalnız Türkiye'ye satar) o ülke ön-seçilir ki İl/İlçe seçimleri
 * hemen görünsün. Birden çok ülkeli bölgede seçim ziyaretçiye bırakılır ("").
 */
export function initialCountryCode(
  current: string | null | undefined,
  region: { countries?: { iso_2?: string | null }[] | null } | null | undefined
): string {
  const code = normalizeCountryCode(current)
  if (code) return code
  const countries = (region?.countries ?? []).map((c) => normalizeCountryCode(c.iso_2)).filter(Boolean)

  return countries.length === 1 ? countries[0] : ""
}
