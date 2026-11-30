import { describe, expect, it } from "vitest"
import {
  freeShippingNoun,
  freeShippingTarget,
  pickFreeShippingTarget,
  type ShippingQuote,
  type ShippingQuoteSeller,
} from "./free-shipping"

const seller = (extra: Partial<ShippingQuoteSeller> = {}): ShippingQuoteSeller => ({
  seller_id: "sel_a",
  desi: 2,
  subtotal: 30000,
  raw_fee: 9000,
  fee: 9000,
  free: false,
  free_shipping_threshold: 50000,
  ...extra,
})

const quote = (sellers: ShippingQuoteSeller[]): ShippingQuote => ({
  currency_code: "TRY",
  amount: sellers.reduce((s, x) => s + x.fee, 0),
  free: sellers.every((x) => x.fee === 0),
  sellers,
  shipping_total: 0,
  stale: false,
})

describe("freeShippingTarget", () => {
  it("eşiği olmayan (null) ya da her zaman ücretsiz (0) satıcının hedefi yok", () => {
    expect(freeShippingTarget(seller({ free_shipping_threshold: null }))).toBeNull()
    expect(freeShippingTarget(seller({ free_shipping_threshold: 0, fee: 0, free: true }))).toBeNull()
  })

  it("kalan tutar ve yüzde satıcının ara toplamından hesaplanır (kuruş)", () => {
    expect(freeShippingTarget(seller())).toEqual({
      seller_id: "sel_a",
      target_amount: 50000,
      current_amount: 30000,
      target_reached: false,
      target_remaining: 20000,
      remaining_percentage: 60,
      saving: 9000,
      mode: "cargo",
    })
  })

  it("ara toplam eşiğe eşitse hedefe ulaşılmıştır", () => {
    const t = freeShippingTarget(seller({ subtotal: 50000, fee: 0, free: true }))!
    expect(t.target_reached).toBe(true)
    expect(t.target_remaining).toBe(0)
    expect(t.remaining_percentage).toBe(100)
  })
})

describe("pickFreeShippingTarget", () => {
  it("teklif yoksa ya da hiçbir satıcının eşiği yoksa hedef yok", () => {
    expect(pickFreeShippingTarget(null)).toBeNull()
    expect(pickFreeShippingTarget(quote([seller({ free_shipping_threshold: null })]))).toBeNull()
  })

  it("ulaşılmamış hedefler arasında eşiğe en yakın olanı seçer", () => {
    const t = pickFreeShippingTarget(
      quote([
        seller({ seller_id: "sel_a", subtotal: 10000, free_shipping_threshold: 50000 }),
        seller({ seller_id: "sel_b", subtotal: 45000, free_shipping_threshold: 50000 }),
        seller({ seller_id: "sel_c", subtotal: 100000, free_shipping_threshold: 50000, fee: 0, free: true }),
      ])
    )
    expect(t?.seller_id).toBe("sel_b")
    expect(t?.target_remaining).toBe(5000)
  })

  it("hepsi ulaşılmışsa ulaşılmış bir hedef döner", () => {
    const t = pickFreeShippingTarget(quote([seller({ subtotal: 60000, fee: 0, free: true })]))
    expect(t?.target_reached).toBe(true)
  })
})

describe("mağaza adı", () => {
  it("teklifteki mağaza adı ve adresi hedefe taşınır; sahipsiz satırda yoktur", () => {
    const t = freeShippingTarget(seller({ seller_handle: "kucukler", seller_name: "Küçükler Mağazası" }))
    expect(t?.seller_handle).toBe("kucukler")
    expect(t?.seller_name).toBe("Küçükler Mağazası")
    const own = freeShippingTarget(seller({ seller_id: null }))
    expect(own?.seller_handle).toBeUndefined()
    expect(own?.seller_name).toBeUndefined()
  })
})

describe("mağaza teslimatı", () => {
  const own = (extra: Partial<ShippingQuoteSeller> = {}) =>
    seller({ mode: "seller", province: "Ankara", lead_days: 2, unserved: false, needs_address: false, ...extra })

  it("mağaza teslimatlı grubun hedefi 'teslimat' olarak işaretlenir, kargo değil", () => {
    const t = freeShippingTarget(own({ raw_fee: 15000, fee: 15000 }))!
    expect(t.mode).toBe("seller")
    expect(t.saving).toBe(15000)
    expect(freeShippingNoun(t)).toBe("teslimat")
    expect(freeShippingNoun(freeShippingTarget(seller())!)).toBe("kargo")
  })

  it("mode göndermeyen (eski) teklif kargo sayılır", () => {
    expect(freeShippingTarget(seller({ mode: undefined }))?.mode).toBe("cargo")
  })

  it("teslim edilemeyen ya da adres bekleyen grubun hedefi yok ('ücretsiz kargo açıldı' denmez)", () => {
    // Ücret bilinmiyor (raw_fee 0); ara toplam eşiği geçse de hedef gösterilmez.
    const unserved = own({ unserved: true, raw_fee: 0, fee: 0, subtotal: 90000 })
    const waiting = own({ needs_address: true, province: undefined, raw_fee: 0, fee: 0, subtotal: 90000 })
    expect(freeShippingTarget(unserved)).toBeNull()
    expect(freeShippingTarget(waiting)).toBeNull()
    expect(pickFreeShippingTarget(quote([unserved, waiting]))).toBeNull()
  })

  it("teslim edilemeyen grup varken kargo grubunun hedefi yine seçilir", () => {
    const t = pickFreeShippingTarget(
      quote([own({ seller_id: "sel_m", unserved: true, raw_fee: 0, fee: 0 }), seller({ seller_id: "sel_k" })])
    )
    expect(t?.seller_id).toBe("sel_k")
    expect(t?.mode).toBe("cargo")
  })

  it("kargo ve mağaza teslimatı karışıkken eşiğe en yakın olan seçilir, türü korunur", () => {
    const t = pickFreeShippingTarget(
      quote([
        seller({ seller_id: "sel_k", subtotal: 10000 }),
        own({ seller_id: "sel_m", subtotal: 48000, raw_fee: 12000, fee: 12000 }),
      ])
    )
    expect(t?.seller_id).toBe("sel_m")
    expect(t?.mode).toBe("seller")
    expect(t?.target_remaining).toBe(2000)
  })
})
