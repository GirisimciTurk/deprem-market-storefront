import { describe, expect, it } from "vitest"
import {
  AGREEMENTS_ACCEPT_FAILED_MESSAGE,
  AGREEMENTS_CHANGED_MESSAGE,
  acceptanceFailure,
  acceptedHashesOf,
  agreementsCartKey,
  formatAcceptedAt,
  hasEveryAgreement,
  shopperIpFrom,
} from "./agreements"

const headers = (h: Record<string, string>) => ({ get: (k: string) => h[k.toLowerCase()] ?? null })

describe("alışverişçinin adresi", () => {
  it("X-Forwarded-For'un ilk adımını alır", () => {
    expect(shopperIpFrom(headers({ "x-forwarded-for": " 203.0.113.7 , 10.0.0.1, 10.0.0.2" }))).toBe("203.0.113.7")
  })

  it("X-Forwarded-For yoksa ya da boşsa X-Real-IP'yi alır", () => {
    expect(shopperIpFrom(headers({ "x-real-ip": "198.51.100.4" }))).toBe("198.51.100.4")
    expect(shopperIpFrom(headers({ "x-forwarded-for": " , 10.0.0.1", "x-real-ip": "198.51.100.4" }))).toBe(
      "198.51.100.4"
    )
  })

  it("ikisi de yoksa boş döner (gobit isteğin adresini saklar)", () => {
    expect(shopperIpFrom(headers({}))).toBe("")
  })
})

describe("kabul edilen özetler", () => {
  const docs = [
    { kind: "pre_information" as const, content_hash: "a".repeat(64) },
    { kind: "distance_sales" as const, content_hash: "b".repeat(64) },
  ]

  it("türüne göre özet haritası kurar", () => {
    expect(acceptedHashesOf(docs)).toEqual({ pre_information: "a".repeat(64), distance_sales: "b".repeat(64) })
  })

  it("iki belge de yoksa kabul gönderilmez", () => {
    expect(hasEveryAgreement(acceptedHashesOf(docs))).toBe(true)
    expect(hasEveryAgreement(acceptedHashesOf(docs.slice(0, 1)))).toBe(false)
    expect(hasEveryAgreement(acceptedHashesOf([{ kind: "pre_information", content_hash: "" }, docs[1]]))).toBe(false)
    expect(hasEveryAgreement(null)).toBe(false)
  })
})

describe("kabulün hatası", () => {
  it("409: sepet değişti, belgeler yeniden okunup gösterilir", () => {
    expect(acceptanceFailure(409)).toEqual({ ok: false, agreementsChanged: true, error: AGREEMENTS_CHANGED_MESSAGE })
  })

  it("başka her hata ödemeyi durdurur, belgeleri yenilemez", () => {
    for (const status of [422, 404, 500, 503, undefined]) {
      expect(acceptanceFailure(status)).toEqual({
        ok: false,
        agreementsChanged: false,
        error: AGREEMENTS_ACCEPT_FAILED_MESSAGE,
      })
    }
  })
})

describe("belgelerin dayandığı sepet hâli", () => {
  const cart = {
    id: "cart_1",
    email: "a@b.test",
    total: 43000,
    items: [{ id: "li_1", variant_id: "v1", quantity: 2, unit_price: 20000, total: 40000 }],
    shipping_methods: [{ id: "sm_1", shipping_option_id: "so_1", amount: 3000 }],
    shipping_address: { first_name: "Deniz", city: "Konya", province: "Selçuklu" },
    billing_address: { first_name: "Deniz", metadata: { invoice_type: "individual" } },
  }

  it("aynı sepet aynı anahtarı verir", () => {
    expect(agreementsCartKey(cart)).toBe(agreementsCartKey(structuredClone(cart)))
  })

  it("adet, teslimat, adres ya da fatura değişince anahtar değişir", () => {
    const key = agreementsCartKey(cart)
    expect(agreementsCartKey({ ...cart, items: [{ ...cart.items[0], quantity: 3 }] })).not.toBe(key)
    expect(agreementsCartKey({ ...cart, shipping_methods: [{ id: "sm_2", shipping_option_id: "so_2", amount: 0 }] })).not.toBe(key)
    expect(agreementsCartKey({ ...cart, shipping_address: { ...cart.shipping_address, province: "Meram" } })).not.toBe(key)
    expect(
      agreementsCartKey({ ...cart, billing_address: { ...cart.billing_address, metadata: { invoice_type: "corporate" } } })
    ).not.toBe(key)
    expect(agreementsCartKey({ ...cart, total: 44000 })).not.toBe(key)
  })
})

describe("kabul zamanı", () => {
  it("Türkiye saatiyle yazılır", () => {
    expect(formatAcceptedAt("2026-11-30T11:05:00Z")).toBe("30.11.2026 14:05")
  })

  it("boş ya da bozuksa boş döner", () => {
    expect(formatAcceptedAt(undefined)).toBe("")
    expect(formatAcceptedAt("dün")).toBe("")
  })
})
