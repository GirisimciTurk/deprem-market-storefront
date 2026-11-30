import { describe, expect, it } from "vitest"
import {
  firstInvoiceError,
  invoiceMetadata,
  invoiceSummaryLines,
  isLegacyTaxLine,
  isValidTckn,
  isValidVkn,
  maskTckn,
  readInvoiceInfo,
  tcknError,
  validateInvoice,
  vknError,
} from "./tax-id"

// Beklenen sonuçlar arka ucun dtm/taxid.go'sundan (go run ile) alındı:
// [numara, ValidVKN, ValidTCKN].
const GO_REFERENCE: [string, boolean, boolean][] = [
  ["1234567890", true, false],
  ["4840847211", true, false],
  ["1234567891", false, false],
  ["0000000000", false, false],
  ["6130013291", false, false],
  ["10000000146", false, true],
  ["19090909018", false, true],
  ["19090909019", false, false],
  ["10000000145", false, false],
  ["01234567890", false, false],
  ["5260181590", false, false],
  ["8301661318", false, false],
  ["6091390996", false, false],
  ["0308246281", false, false],
  ["9482199351", false, false],
  ["8190937865", false, false],
  ["7975432319", false, false],
  ["4875749118", false, false],
  ["6252760189", false, false],
  ["5559797114", false, false],
  ["7104974650", false, false],
  ["7529170342", false, false],
  ["3667127684", true, false],
  ["2684656321", false, false],
  ["2233079244", true, false],
  ["0268599528", false, false],
  ["9078666617", false, false],
  ["6031372159", false, false],
  ["0109281590", false, false],
  ["1396245957", false, false],
  ["1177774121", true, false],
  ["5472803852", false, false],
  ["8084148525", false, false],
  ["3888539336", false, false],
  ["3387500474", false, false],
  ["3957551313", false, false],
  ["7353799075", false, false],
  ["1163726516", false, false],
  ["7612220297", false, false],
  ["2997528820", false, false],
  ["01826330434", false, false],
  ["83954862057", false, false],
  ["98682828807", false, false],
  ["29022279180", false, false],
  ["58887180334", false, false],
  ["01878017598", false, false],
  ["98347887838", false, false],
  ["48372616751", false, false],
  ["36134125242", false, false],
  ["73167232686", false, false],
  ["56355150587", false, false],
  ["70658948113", false, false],
  ["11440242646", false, false],
  ["28897514026", false, false],
  ["14014193141", false, false],
  ["70586492083", false, false],
  ["12402344834", false, false],
  ["78245040008", false, false],
  ["83873716786", false, false],
  ["84335326502", false, false],
  ["01462016849", false, false],
  ["34072247045", false, false],
  ["58530435205", false, false],
  ["61748338014", false, false],
  ["12690604431", false, false],
  ["98296572492", false, false],
  ["08682889093", false, false],
  ["10025167800", false, true],
  ["83740718818", false, false],
  ["17414333776", false, false],
]

describe("TCKN / VKN sağlaması (dtm/taxid.go ile aynı)", () => {
  it.each(GO_REFERENCE)("%s → VKN %s, TCKN %s", (n, vkn, tckn) => {
    expect(isValidVkn(n)).toBe(vkn)
    expect(isValidTckn(n)).toBe(tckn)
  })

  it("rakam dışı karakterleri atar", () => {
    expect(isValidVkn("123 456 78 90")).toBe(true)
    expect(isValidTckn("100-000-001-46")).toBe(true)
  })

  it("onuncu hanenin eksi ara sonucunu Go gibi yukarı katlar", () => {
    // tek haneler toplamı 1, çift haneler 36: 7 - 36 = -29 → 1
    expect(isValidTckn("19090909018")).toBe(true)
  })
})

describe("alan hataları", () => {
  it("TCKN boşsa hata yok, kısa ya da geçersizse Türkçe hata", () => {
    expect(tcknError("")).toBeNull()
    expect(tcknError("123")).toBe("T.C. Kimlik Numarası 11 haneli olmalıdır.")
    expect(tcknError("10000000145")).toBe("Geçersiz T.C. Kimlik Numarası.")
    expect(tcknError("10000000146")).toBeNull()
  })

  it("VKN zorunlu, 10 hane ve sağlaması doğru", () => {
    expect(vknError("")).toBe("Vergi Kimlik Numarası gerekli.")
    expect(vknError("12345")).toBe("Vergi Kimlik Numarası 10 haneli olmalıdır.")
    expect(vknError("1234567891")).toBe("Geçersiz Vergi Kimlik Numarası.")
    expect(vknError("1234567890")).toBeNull()
  })
})

describe("validateInvoice", () => {
  it("bireysel: TCKN isteğe bağlı", () => {
    expect(validateInvoice({ invoice_type: "individual" })).toEqual({ info: { invoice_type: "individual" }, errors: {} })
    expect(validateInvoice({ invoice_type: "individual", tckn: " 100 000 001 46 " }).info).toEqual({
      invoice_type: "individual",
      tckn: "10000000146",
    })
    expect(validateInvoice({ invoice_type: "individual", tckn: "10000000145" }).errors.tckn).toBeTruthy()
  })

  it("bilinmeyen tip bireysel sayılır", () => {
    expect(validateInvoice({ invoice_type: "x" }).info.invoice_type).toBe("individual")
  })

  it("kurumsal: unvan, vergi dairesi ve VKN zorunlu", () => {
    const { errors } = validateInvoice({ invoice_type: "corporate" })
    expect(Object.keys(errors).sort()).toEqual(["company_title", "tax_office", "vkn"])
    expect(firstInvoiceError(errors)).toBe("Firma unvanı gerekli.")

    const ok = validateInvoice({
      invoice_type: "corporate",
      company_title: " Örnek A.Ş. ",
      tax_office: "Kadıköy",
      vkn: "1234567890",
      tckn: "10000000146",
    })
    expect(ok.errors).toEqual({})
    expect(ok.info).toEqual({
      invoice_type: "corporate",
      company_title: "Örnek A.Ş.",
      tax_office: "Kadıköy",
      vkn: "1234567890",
    })
    expect(firstInvoiceError(ok.errors)).toBeNull()
  })
})

describe("metadata ve eski address_2", () => {
  it("metadata anahtarları dtm'nin okuduklarıyla aynı", () => {
    expect(invoiceMetadata({ invoice_type: "individual" })).toEqual({ invoice_type: "individual" })
    expect(invoiceMetadata({ invoice_type: "individual", tckn: "10000000146" })).toEqual({
      invoice_type: "individual",
      tckn: "10000000146",
    })
    expect(
      invoiceMetadata({ invoice_type: "corporate", company_title: "A", tax_office: "B", vkn: "1234567890" })
    ).toEqual({ invoice_type: "corporate", company_title: "A", tax_office: "B", vkn: "1234567890" })
  })

  it("önce metadata okunur", () => {
    expect(
      readInvoiceInfo({ address_2: "TCKN: 10000000146", metadata: { invoice_type: "corporate", vkn: "1234567890" } })
    ).toEqual({ invoice_type: "corporate", company_title: "", tax_office: "", vkn: "1234567890" })
  })

  it("eski sepetin address_2 metni gösterim için okunur", () => {
    expect(readInvoiceInfo({ address_2: "TCKN: 10000000146" })).toEqual({
      invoice_type: "individual",
      tckn: "10000000146",
    })
    expect(
      readInvoiceInfo({ company: "Örnek Ltd.", address_2: "Vergi No: 1234567890, Vergi Dairesi: Çankaya" })
    ).toEqual({ invoice_type: "corporate", company_title: "Örnek Ltd.", vkn: "1234567890", tax_office: "Çankaya" })
    expect(readInvoiceInfo({ address_2: "Kat 3 Daire 5" })).toBeNull()
    expect(readInvoiceInfo(null)).toBeNull()
  })

  it("eski vergi satırını adres satırından ayırır", () => {
    expect(isLegacyTaxLine("TCKN: 1")).toBe(true)
    expect(isLegacyTaxLine("Vergi No: 1")).toBe(true)
    expect(isLegacyTaxLine("Kat 3")).toBe(false)
    expect(isLegacyTaxLine(null)).toBe(false)
  })

  it("özet satırları; TCKN maskeli", () => {
    expect(maskTckn("10000000146")).toBe("100******46")
    expect(invoiceSummaryLines({ invoice_type: "individual", tckn: "10000000146" })).toEqual([
      "Bireysel fatura",
      "TCKN: 100******46",
    ])
    expect(invoiceSummaryLines({ invoice_type: "individual" })).toEqual(["Bireysel fatura"])
    expect(
      invoiceSummaryLines({ invoice_type: "corporate", company_title: "Örnek A.Ş.", tax_office: "Kadıköy", vkn: "1234567890" })
    ).toEqual(["Kurumsal fatura", "Örnek A.Ş.", "Kadıköy V.D. · VKN: 1234567890"])
    expect(invoiceSummaryLines(null)).toEqual([])
  })
})
