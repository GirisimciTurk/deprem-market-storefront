import { describe, expect, it } from "vitest"
import {
  META_DESCRIPTION_MAX,
  buildMetaDescription,
  canonicalPath,
  categoryMetaDescription,
  productBrandName,
  productMetaDescription,
  toPlainText,
} from "./seo"

describe("canonical yol", () => {
  it("ana sayfada sondaki eğik çizgiyi koymaz", () => {
    expect(canonicalPath("/")).toBe("/tr")
    expect(canonicalPath("")).toBe("/tr")
    expect(canonicalPath("/products/kask")).toBe("/tr/products/kask")
  })
})

describe("meta açıklaması", () => {
  it("HTML ve Markdown işaretlerini düz metne çevirir", () => {
    expect(toPlainText("<p>Su <strong>geçirmez</strong></p>\n\n## Başlık [bağlantı](https://x.y)")).toBe(
      "Su geçirmez Başlık bağlantı"
    )
  })

  it("kısa metni olduğu gibi bırakır", () => {
    expect(buildMetaDescription("Baş bölgesini koruyan baret")).toBe("Baş bölgesini koruyan baret")
  })

  it("uzun metni sözcük sınırında ~155 karakterde keser ve … ekler", () => {
    const long = "Deprem çantası ".repeat(30)
    const d = buildMetaDescription(long)
    expect(d.length).toBeLessThanOrEqual(META_DESCRIPTION_MAX)
    expect(d.endsWith("…")).toBe(true)
    expect(d).not.toMatch(/\s…$/)
    expect(d.slice(0, -1).endsWith("çantası")).toBe(true)
  })

  it("metin boşsa yedeği kullanır", () => {
    expect(buildMetaDescription("   ", "Yedek açıklama")).toBe("Yedek açıklama")
    expect(buildMetaDescription(null, "")).toBe("")
  })
})

describe("ürün meta açıklaması", () => {
  it("ürün açıklamasından üretir", () => {
    expect(
      productMetaDescription({ title: "Kask", description: "Baş bölgesini koruyan baret", categories: [] })
    ).toBe("Baş bölgesini koruyan baret")
  })

  it("açıklama yoksa ürün adı ve kategoriden üretir", () => {
    expect(
      productMetaDescription({ title: "Kask", description: "", categories: [{ name: "Koruyucu Baret ve Kasklar" }] })
    ).toBe("Kask – Koruyucu Baret ve Kasklar kategorisinde, depremTek Market'te.")
    expect(productMetaDescription({ title: "Kask", description: null })).toBe("Kask – depremTek Market.")
  })
})

describe("kategori meta açıklaması", () => {
  it("kategori açıklaması varsa onu, yoksa ada dayalı cümleyi kullanır", () => {
    expect(categoryMetaDescription({ name: "Çadırlar", description: "Afet çadırları" })).toBe("Afet çadırları")
    expect(categoryMetaDescription({ name: "Çadırlar", description: "" })).toContain("Çadırlar kategorisindeki")
  })
})

describe("ürün markası", () => {
  it("markayı alt başlıktan okur, yoksa undefined döner", () => {
    expect(productBrandName({ subtitle: "Quechua" })).toBe("Quechua")
    expect(productBrandName({ subtitle: "  " })).toBeUndefined()
    expect(productBrandName({ subtitle: null })).toBeUndefined()
  })
})
