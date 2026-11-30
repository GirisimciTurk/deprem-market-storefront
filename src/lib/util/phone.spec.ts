import { describe, expect, it } from "vitest"
import { formatTrPhone, isTrMobile, normalizeTrPhone, phoneError } from "./phone"

describe("normalizeTrPhone", () => {
  it.each([
    ["0555 123 45 67", "+905551234567"],
    ["05551234567", "+905551234567"],
    ["+90 555 123 45 67", "+905551234567"],
    ["+905551234567", "+905551234567"],
    ["90 555 123 45 67", "+905551234567"],
    ["0090 555 123 45 67", "+905551234567"],
    ["5551234567", "+905551234567"],
    ["(0555) 123-45-67", "+905551234567"],
    ["0212 123 45 67", "+902121234567"],
    ["(0312) 444 55 66", "+903124445566"],
    ["0850 123 45 67", "+908501234567"],
  ])("%s → %s", (raw, want) => {
    expect(normalizeTrPhone(raw)).toBe(want)
  })

  it.each(["", "   ", "123", "0555 123 45", "05551234567890", "+1 212 555 1234", "0111 123 45 67", "abc5551234567", "0655 123 45 67"])(
    "%s geçersiz",
    (raw) => {
      expect(normalizeTrPhone(raw)).toBeNull()
    }
  )

  it("cep numarasını ayırır", () => {
    expect(isTrMobile("0555 123 45 67")).toBe(true)
    expect(isTrMobile("0212 123 45 67")).toBe(false)
  })
})

describe("phoneError / formatTrPhone", () => {
  it("boş ve geçersizde Türkçe metin", () => {
    expect(phoneError("")).toBe("Telefon numarası gerekli.")
    expect(phoneError("123")).toMatch(/Geçerli bir telefon numarası/)
    expect(phoneError("0555 123 45 67")).toBeNull()
  })

  it("gösterim biçimi", () => {
    expect(formatTrPhone("+905551234567")).toBe("0555 123 45 67")
    expect(formatTrPhone("bilinmiyor")).toBe("bilinmiyor")
    expect(formatTrPhone(null)).toBe("")
  })
})
