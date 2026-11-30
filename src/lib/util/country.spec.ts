import { describe, expect, it } from "vitest"
import { initialCountryCode, isTurkey, normalizeCountryCode, sameCountry, withNormalizedCountry } from "./country"

describe("ülke kodu", () => {
  it("gobit'in büyük harfli kodunu küçültür", () => {
    expect(normalizeCountryCode("TR")).toBe("tr")
    expect(normalizeCountryCode(" Tr ")).toBe("tr")
    expect(normalizeCountryCode(null)).toBe("")
    expect(normalizeCountryCode(undefined)).toBe("")
  })

  it("karşılaştırma büyük/küçük harfe duyarsız; boş kod eşleşmez", () => {
    expect(sameCountry("TR", "tr")).toBe(true)
    expect(sameCountry("tr", "de")).toBe(false)
    expect(sameCountry("", "")).toBe(false)
    expect(isTurkey("TR")).toBe(true)
    expect(isTurkey("tr")).toBe(true)
    expect(isTurkey("DE")).toBe(false)
  })

  it("adresin kopyasını küçük harfli kodla döner", () => {
    const a = { city: "Ankara", country_code: "TR" }
    expect(withNormalizedCountry(a)).toEqual({ city: "Ankara", country_code: "tr" })
    expect(a.country_code).toBe("TR")
    const noCode: { city: string; country_code?: string } = { city: "X" }
    expect(withNormalizedCountry(noCode)).toEqual({ city: "X" })
    expect(withNormalizedCountry(null)).toBeUndefined()
  })
})

describe("adres formunun başlangıç ülkesi", () => {
  const tr = { countries: [{ iso_2: "tr" }] }

  it("adreste ülke varsa onu (küçük harfle) kullanır", () => {
    expect(initialCountryCode("TR", tr)).toBe("tr")
    expect(initialCountryCode("de", tr)).toBe("de")
  })

  it("adres boşsa bölgenin tek ülkesini ön-seçer", () => {
    expect(initialCountryCode("", tr)).toBe("tr")
    expect(initialCountryCode(null, { countries: [{ iso_2: "TR" }] })).toBe("tr")
  })

  it("bölgede birden çok ülke ya da hiç ülke yoksa boş bırakır", () => {
    expect(initialCountryCode("", { countries: [{ iso_2: "tr" }, { iso_2: "de" }] })).toBe("")
    expect(initialCountryCode(undefined, { countries: [] })).toBe("")
    expect(initialCountryCode(undefined, undefined)).toBe("")
  })
})
