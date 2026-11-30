// T.C. Kimlik No (TCKN) ve Vergi Kimlik No (VKN) doğrulaması ile ödeme
// adımının fatura bilgileri. Algoritmalar arka ucun dtm/taxid.go'su ile
// formül formül aynıdır (çevrimdışı sağlama: yazım hatasını ve uydurma
// numarayı yakalar, numaranın kişiye/firmaya ait olduğunu kanıtlamaz).
//
// Fatura bilgileri fatura adresinin metadata'sında durur (dtm
// siparis_vendor.go aynı anahtarları okur): invoice_type ("individual" |
// "corporate"), tckn, company_title, tax_office, vkn. Eski sepetlerde vergi
// numaraları address_2 metnindeydi ("TCKN: …", "Vergi No: …, Vergi Dairesi: …");
// onlar yalnız gösterim için okunur.

/** Yalnız rakamlar. */
export const stripTaxId = (s?: string | null): string => (s ?? "").replace(/\D/g, "")

function pow2mod9(n: number): number {
  let v = 1
  for (let i = 0; i < n; i++) v = (v * 2) % 9

  return v
}

function vknChecksum(s: string): boolean {
  let sum = 0
  for (let i = 0; i < 9; i++) {
    const d = s.charCodeAt(i) - 48
    let tmp = (d + (9 - i)) % 10
    if (tmp !== 0) {
      tmp = (tmp * pow2mod9(9 - i)) % 9
      if (tmp === 0) tmp = 9
    }
    sum += tmp
  }

  return (10 - (sum % 10)) % 10 === s.charCodeAt(9) - 48
}

function tcknChecksum(s: string): boolean {
  if (s[0] === "0") return false
  const d = Array.from(s, (c) => c.charCodeAt(0) - 48)
  const oddSum = d[0] + d[2] + d[4] + d[6] + d[8]
  const evenSum = d[1] + d[3] + d[5] + d[7]
  const tenth = (((oddSum * 7 - evenSum) % 10) + 10) % 10
  if (tenth !== d[9]) return false
  const sum = d.slice(0, 10).reduce((a, b) => a + b, 0)

  return sum % 10 === d[10]
}

/** Firmanın 10 haneli vergi numarası sağlamayı geçiyor mu. */
export function isValidVkn(raw?: string | null): boolean {
  const s = stripTaxId(raw)

  return s.length === 10 && vknChecksum(s)
}

/** Kişinin 11 haneli T.C. kimlik numarası sağlamayı geçiyor mu. */
export function isValidTckn(raw?: string | null): boolean {
  const s = stripTaxId(raw)

  return s.length === 11 && tcknChecksum(s)
}

// --- Fatura bilgileri --------------------------------------------------------

export type InvoiceType = "individual" | "corporate"

export type InvoiceInfo = {
  invoice_type: InvoiceType
  tckn?: string
  company_title?: string
  tax_office?: string
  vkn?: string
}

export type InvoiceInput = {
  invoice_type?: string | null
  tckn?: string | null
  company_title?: string | null
  tax_office?: string | null
  vkn?: string | null
}

export type InvoiceField = "tckn" | "company_title" | "tax_office" | "vkn"

export const TCKN_LENGTH_ERROR = "T.C. Kimlik Numarası 11 haneli olmalıdır."
export const TCKN_INVALID_ERROR = "Geçersiz T.C. Kimlik Numarası."
export const VKN_REQUIRED_ERROR = "Vergi Kimlik Numarası gerekli."
export const VKN_LENGTH_ERROR = "Vergi Kimlik Numarası 10 haneli olmalıdır."
export const VKN_INVALID_ERROR = "Geçersiz Vergi Kimlik Numarası."
export const COMPANY_TITLE_REQUIRED = "Firma unvanı gerekli."
export const TAX_OFFICE_REQUIRED = "Vergi dairesi gerekli."

/** TCKN alanının hatası (boş geçerlidir: bireysel faturada isteğe bağlı). */
export function tcknError(raw?: string | null): string | null {
  const s = stripTaxId(raw)
  if (!s) return null
  if (s.length !== 11) return TCKN_LENGTH_ERROR

  return tcknChecksum(s) ? null : TCKN_INVALID_ERROR
}

/** VKN alanının hatası (kurumsal faturada zorunlu). */
export function vknError(raw?: string | null): string | null {
  const s = stripTaxId(raw)
  if (!s) return VKN_REQUIRED_ERROR
  if (s.length !== 10) return VKN_LENGTH_ERROR

  return vknChecksum(s) ? null : VKN_INVALID_ERROR
}

/**
 * Formdan gelen fatura bilgisini doğrular ve temizler. Bireysel: TCKN isteğe
 * bağlı, girildiyse sağlaması doğru olmalı. Kurumsal: firma unvanı, vergi
 * dairesi ve sağlaması doğru VKN zorunlu.
 */
export function validateInvoice(input: InvoiceInput): {
  info: InvoiceInfo
  errors: Partial<Record<InvoiceField, string>>
} {
  const corporate = input.invoice_type === "corporate"
  const errors: Partial<Record<InvoiceField, string>> = {}

  if (!corporate) {
    const tckn = stripTaxId(input.tckn)
    const e = tcknError(tckn)
    if (e) errors.tckn = e

    return { info: { invoice_type: "individual", ...(tckn ? { tckn } : {}) }, errors }
  }

  const company_title = (input.company_title ?? "").trim()
  const tax_office = (input.tax_office ?? "").trim()
  const vkn = stripTaxId(input.vkn)
  if (!company_title) errors.company_title = COMPANY_TITLE_REQUIRED
  if (!tax_office) errors.tax_office = TAX_OFFICE_REQUIRED
  const ve = vknError(vkn)
  if (ve) errors.vkn = ve

  return { info: { invoice_type: "corporate", company_title, tax_office, vkn }, errors }
}

/** İlk hata metni (sunucu eyleminin tek satırlık yanıtı için); hata yoksa null. */
export function firstInvoiceError(errors: Partial<Record<InvoiceField, string>>): string | null {
  for (const k of ["company_title", "tax_office", "vkn", "tckn"] as InvoiceField[]) {
    if (errors[k]) return errors[k]!
  }

  return null
}

/** Fatura adresinin metadata'sına yazılacak anahtarlar (boş olanlar yazılmaz). */
export function invoiceMetadata(info: InvoiceInfo): Record<string, string> {
  if (info.invoice_type === "corporate") {
    return {
      invoice_type: "corporate",
      company_title: info.company_title ?? "",
      tax_office: info.tax_office ?? "",
      vkn: info.vkn ?? "",
    }
  }

  return { invoice_type: "individual", ...(info.tckn ? { tckn: info.tckn } : {}) }
}

const LEGACY_TCKN = /^TCKN:\s*/
const LEGACY_VKN = /^Vergi No:\s*/

/** address_2 eski biçimde vergi bilgisi mi taşıyor ("TCKN: …" / "Vergi No: …"). */
export const isLegacyTaxLine = (address2?: string | null): boolean =>
  LEGACY_TCKN.test(address2 ?? "") || LEGACY_VKN.test(address2 ?? "")

type AddressLike = {
  company?: string | null
  address_2?: string | null
  metadata?: Record<string, unknown> | null
}

/**
 * Adresin fatura bilgisi: önce metadata, yoksa eski address_2 metni. Hiçbiri
 * yoksa null.
 */
export function readInvoiceInfo(a?: AddressLike | null): InvoiceInfo | null {
  if (!a) return null
  const m = a.metadata ?? {}
  const str = (k: string) => (typeof m[k] === "string" ? (m[k] as string).trim() : "")
  const type = str("invoice_type")
  if (type === "corporate") {
    return { invoice_type: "corporate", company_title: str("company_title"), tax_office: str("tax_office"), vkn: str("vkn") }
  }
  if (type === "individual") {
    const tckn = str("tckn")
    return { invoice_type: "individual", ...(tckn ? { tckn } : {}) }
  }

  const line = (a.address_2 ?? "").trim()
  if (LEGACY_TCKN.test(line)) {
    const tckn = stripTaxId(line.replace(LEGACY_TCKN, ""))
    return { invoice_type: "individual", ...(tckn ? { tckn } : {}) }
  }
  if (LEGACY_VKN.test(line)) {
    const [vknPart, officePart] = line.split(/,\s*/)
    return {
      invoice_type: "corporate",
      company_title: (a.company ?? "").trim(),
      vkn: stripTaxId(vknPart),
      tax_office: (officePart ?? "").replace(/^Vergi Dairesi:\s*/, "").trim(),
    }
  }

  return null
}

/** Kimlik numarasının ekranda gösterilen hâli: ilk 3 ve son 2 hane ("123******46"). */
export function maskTckn(tckn?: string | null): string {
  const s = stripTaxId(tckn)
  if (s.length < 6) return s

  return `${s.slice(0, 3)}${"*".repeat(s.length - 5)}${s.slice(-2)}`
}

/** Özetlerde gösterilen satırlar (TCKN maskeli). */
export function invoiceSummaryLines(info: InvoiceInfo | null | undefined): string[] {
  if (!info) return []
  if (info.invoice_type === "corporate") {
    return [
      "Kurumsal fatura",
      info.company_title || "",
      [info.tax_office ? `${info.tax_office} V.D.` : "", info.vkn ? `VKN: ${info.vkn}` : ""].filter(Boolean).join(" · "),
    ].filter(Boolean)
  }

  return ["Bireysel fatura", info.tckn ? `TCKN: ${maskTckn(info.tckn)}` : ""].filter(Boolean)
}
