import { describe, expect, it } from "vitest"
import {
  CARGO_DELIVERY_TEXT,
  deliveryLineLabel,
  deliveryProblems,
  formatDeliveryDeadline,
  hasPurchasableVariant,
  hasUnserved,
  isQuoteBlocked,
  productDeliveryNotice,
  shopperDeliveryState,
  splitFees,
  toDative,
  type ShopperDelivery,
} from "./delivery"
import type { ShippingQuote, ShippingQuoteSeller } from "./free-shipping"

const group = (extra: Partial<ShippingQuoteSeller> = {}): ShippingQuoteSeller => ({
  seller_id: "sel_a",
  seller_name: "Küçükler Mağazası",
  desi: 2,
  subtotal: 30000,
  raw_fee: 9000,
  fee: 9000,
  free: false,
  free_shipping_threshold: null,
  mode: "cargo",
  unserved: false,
  needs_address: false,
  ...extra,
})

const quote = (sellers: ShippingQuoteSeller[], blocked = false): ShippingQuote => ({
  currency_code: "TRY",
  amount: sellers.reduce((s, x) => s + x.fee, 0),
  free: false,
  sellers,
  shipping_total: 0,
  stale: false,
  blocked,
})

describe("toDative", () => {
  it("il adına ünlü uyumuna göre yönelme eki getirir", () => {
    expect(toDative("Ankara")).toBe("Ankara'ya")
    expect(toDative("İstanbul")).toBe("İstanbul'a")
    expect(toDative("İzmir")).toBe("İzmir'e")
    expect(toDative("Rize")).toBe("Rize'ye")
    expect(toDative("Muş")).toBe("Muş'a")
    expect(toDative("Kilis")).toBe("Kilis'e")
    expect(toDative("Iğdır")).toBe("Iğdır'a")
    expect(toDative("Düzce")).toBe("Düzce'ye")
    expect(toDative("Şanlıurfa")).toBe("Şanlıurfa'ya")
    expect(toDative("Kahramanmaraş")).toBe("Kahramanmaraş'a")
  })
})

describe("splitFees", () => {
  const fees = ["Adana", "Ankara", "Bursa", "İstanbul", "İzmir", "Konya"].map((province, i) => ({
    province,
    fee: (i + 1) * 1000,
  }))

  it("kısa listeyi olduğu gibi gösterir (tek il için 'tüm iller' açılmaz)", () => {
    expect(splitFees(fees.slice(0, 5))).toEqual({ shown: fees.slice(0, 5), rest: [] })
  })

  it("uzun listenin ilk illerini gösterir, kalanı ayırır", () => {
    const { shown, rest } = splitFees(fees)
    expect(shown.map((f) => f.province)).toEqual(["Adana", "Ankara", "Bursa", "İstanbul"])
    expect(rest.map((f) => f.province)).toEqual(["İzmir", "Konya"])
  })
})

describe("deliveryLineLabel", () => {
  it("mağaza teslimatını ilin adıyla, kargoyu kargo diye adlandırır", () => {
    expect(deliveryLineLabel(group({ mode: "seller", province: "Ankara" }))).toBe("Mağaza teslimatı (Ankara)")
    expect(deliveryLineLabel(group({ mode: "seller" }))).toBe("Mağaza teslimatı")
    expect(deliveryLineLabel(group())).toBe("Kargo")
    expect(deliveryLineLabel(group({ mode: undefined }))).toBe("Kargo")
  })
})

describe("deliveryProblems ve engel", () => {
  it("sorunsuz teklifte sorun yok, sepet engelli değil", () => {
    const q = quote([group(), group({ seller_id: "sel_b", mode: "seller", province: "Ankara" })])
    expect(deliveryProblems(q)).toEqual([])
    expect(isQuoteBlocked(q)).toBe(false)
    expect(isQuoteBlocked(null)).toBe(false)
  })

  it("ile gitmeyen mağaza adıyla ve ilin yönelme hâliyle yazılır", () => {
    const q = quote([group({ mode: "seller", province: "İzmir", unserved: true, fee: 0, raw_fee: 0 })], true)
    expect(deliveryProblems(q)).toEqual([
      {
        seller_id: "sel_a",
        seller_name: "Küçükler Mağazası",
        kind: "unserved",
        message: "Küçükler Mağazası bu ürünleri İzmir'e teslim etmiyor",
      },
    ])
    expect(isQuoteBlocked(q)).toBe(true)
    expect(hasUnserved(q)).toBe(true)
  })

  it("teslimatı kapalı mağaza (il yokken de) 'şu anda teslimat yapmıyor' der", () => {
    const [p] = deliveryProblems(quote([group({ mode: "seller", unserved: true, seller_name: undefined })]))
    expect(p.message).toBe("Mağaza şu anda teslimat yapmıyor")
  })

  it("adres bekleyen mağaza teslimatı engeller ama 'teslim etmiyor' sayılmaz", () => {
    const q = quote([group({ mode: "seller", needs_address: true, fee: 0, raw_fee: 0 })])
    expect(deliveryProblems(q)[0]).toMatchObject({
      kind: "needs_address",
      message: "Teslimat ücreti adres girilince hesaplanır",
    })
    expect(isQuoteBlocked(q)).toBe(true)
    expect(hasUnserved(q)).toBe(false)
  })

  it("blocked bayrağı tek başına da engeller", () => {
    expect(isQuoteBlocked(quote([group()], true))).toBe(true)
  })
})

describe("shopperDeliveryState", () => {
  const d = (extra: Partial<ShopperDelivery> = {}): ShopperDelivery => ({
    id: "so_1",
    seller_name: "Küçükler Mağazası",
    province: "Ankara",
    status: "shipped",
    shipped_at: "2026-11-28T09:00:00Z",
    claimed_at: null,
    delivered_at: null,
    disputed_at: null,
    confirm_by: null,
    ...extra,
  })

  it("aşamaları ayırır", () => {
    expect(shopperDeliveryState(d({ status: "pending", shipped_at: null }))).toBe("pending")
    expect(shopperDeliveryState(d())).toBe("shipped")
    expect(shopperDeliveryState(d({ claimed_at: "2026-11-29T10:00:00Z" }))).toBe("claimed")
    expect(
      shopperDeliveryState(d({ claimed_at: "2026-11-29T10:00:00Z", disputed_at: "2026-11-29T12:00:00Z" }))
    ).toBe("disputed")
    expect(shopperDeliveryState(d({ status: "delivered", delivered_at: "2026-11-30T10:00:00Z" }))).toBe("delivered")
    expect(shopperDeliveryState(d({ status: "canceled" }))).toBe("canceled")
  })

  it("itirazlı teslimatı operatör onaylarsa teslim alındı görünür", () => {
    expect(
      shopperDeliveryState(
        d({ status: "delivered", disputed_at: "2026-11-29T12:00:00Z", delivered_at: "2026-11-30T10:00:00Z" })
      )
    ).toBe("delivered")
  })
})

describe("formatDeliveryDeadline", () => {
  it("Türkiye saatiyle tarih ve saat yazar", () => {
    expect(formatDeliveryDeadline("2026-12-02T11:30:00Z")).toBe("2 Aralık 2026 14:30")
  })
})

describe("ürün sayfası teslimat bilgisi", () => {
  const seller = { mode: "seller" as const, active: true, seller_name: "Küçükler Mağazası", lead_days: 3 }

  it("stokta olmayan üründe hiçbir teslimat vaadi göstermez", () => {
    expect(productDeliveryNotice({ delivery: seller, inStock: false })).toBeNull()
    expect(productDeliveryNotice({ delivery: null, inStock: false, cargoLeadDays: "2" })).toBeNull()
  })

  it("kargo ürününde tarih vermeyen genel cümleyi gösterir", () => {
    const n = productDeliveryNotice({ delivery: { mode: "cargo", active: false }, inStock: true })
    expect(n).toEqual({ kind: "cargo", text: CARGO_DELIVERY_TEXT, leadLine: null })
    expect(JSON.stringify(n)).not.toMatch(/kapında|Hızlı|iş günü/)
  })

  it("teslim şekli okunamazsa kargo varsayar; satıcının kargoya veriliş süresini ekler", () => {
    expect(productDeliveryNotice({ delivery: null, inStock: true, cargoLeadDays: "2" })).toEqual({
      kind: "cargo",
      text: CARGO_DELIVERY_TEXT,
      leadLine: "Satıcının belirttiği kargoya veriliş süresi: 2 gün",
    })
    expect(productDeliveryNotice({ delivery: null, inStock: true, cargoLeadDays: "abc" })?.leadLine).toBeNull()
    expect(productDeliveryNotice({ delivery: null, inStock: true, cargoLeadDays: 0 })?.leadLine).toBeNull()
  })

  it("mağaza teslimatında satıcının teslim süresini gösterir", () => {
    expect(productDeliveryNotice({ delivery: seller, inStock: true })).toEqual({
      kind: "seller",
      active: true,
      seller: "Küçükler Mağazası",
      leadLine: "Satıcının belirttiği teslim süresi: 3 gün",
    })
  })

  it("teslimatı kapalı mağazada süre vermez", () => {
    expect(productDeliveryNotice({ delivery: { ...seller, active: false }, inStock: true })).toMatchObject({
      kind: "seller",
      active: false,
      leadLine: null,
    })
  })
})

describe("satın alınabilir varyant", () => {
  it("stok, stok takibi dışı ya da ön sipariş varsa true", () => {
    expect(hasPurchasableVariant([{ manage_inventory: true, inventory_quantity: 2 }])).toBe(true)
    expect(hasPurchasableVariant([{ manage_inventory: false, inventory_quantity: 0 }])).toBe(true)
    expect(hasPurchasableVariant([{ manage_inventory: true, allow_backorder: true, inventory_quantity: 0 }])).toBe(true)
  })

  it("tüm varyantlar tükendiyse ya da varyant yoksa false", () => {
    expect(hasPurchasableVariant([{ manage_inventory: true, inventory_quantity: 0 }])).toBe(false)
    expect(hasPurchasableVariant([])).toBe(false)
    expect(hasPurchasableVariant(undefined)).toBe(false)
  })
})
