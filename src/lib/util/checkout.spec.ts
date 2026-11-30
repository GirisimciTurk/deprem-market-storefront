import { describe, expect, it } from "vitest"
import {
  GENERIC_CHECKOUT_ERROR,
  addressPlace,
  checkoutErrorMessage,
  deliveryOptionLabel,
  hasValidRegion,
  isAddressComplete,
  needsRequote,
  orderShippingLabel,
  regionError,
} from "./checkout"
import type { ShippingQuoteSeller } from "./free-shipping"

const seller = (o: Partial<ShippingQuoteSeller> = {}): ShippingQuoteSeller => ({
  seller_id: "s1",
  desi: 1,
  subtotal: 1000,
  raw_fee: 100,
  fee: 100,
  free: false,
  free_shipping_threshold: null,
  ...o,
})

describe("adres il/ilçe ve telefon", () => {
  it("İlçe / İl gösterimi", () => {
    expect(addressPlace({ city: "İzmir", province: "Konak" })).toBe("Konak / İzmir")
    expect(addressPlace({ city: "İzmir" })).toBe("İzmir")
    expect(addressPlace(null)).toBe("")
  })

  it("Türkiye adresinde il ve ilçe listeden olmalı (büyük harfli ülke kodu da)", () => {
    expect(hasValidRegion({ country_code: "TR", city: "Ankara", province: "Çankaya" })).toBe(true)
    expect(hasValidRegion({ country_code: "tr", city: "Ankara", province: "Konak" })).toBe(false)
    expect(hasValidRegion({ country_code: "tr", city: "ANKARA", province: "Çankaya" })).toBe(false)
    expect(hasValidRegion({ country_code: "de", city: "Berlin" })).toBe(true)
    expect(regionError({ country_code: "tr", city: "Ankara", province: "" })).toBe("Lütfen ilçe seçin.")
    expect(regionError({ country_code: "tr", city: "", province: "" })).toBe("Lütfen il ve ilçe seçin.")
    expect(regionError({ country_code: "tr", city: "Ankara", province: "Çankaya" })).toBeNull()
  })

  it("kayıtlı adres telefonsuzsa ya da il/ilçesi geçersizse eksik", () => {
    const ok = { country_code: "TR", city: "Ankara", province: "Çankaya", phone: "0555 123 45 67" }
    expect(isAddressComplete(ok)).toBe(true)
    expect(isAddressComplete({ ...ok, phone: "" })).toBe(false)
    expect(isAddressComplete({ ...ok, phone: "123" })).toBe(false)
    expect(isAddressComplete({ ...ok, province: "Kadıköy" })).toBe(false)
    expect(isAddressComplete(null)).toBe(false)
  })
})

describe("needsRequote", () => {
  it("yalnız teklif bayat ve teslimat seçiliyse", () => {
    expect(needsRequote({ stale: true }, { shipping_methods: [{}] })).toBe(true)
    expect(needsRequote({ stale: true }, { shipping_methods: [] })).toBe(false)
    expect(needsRequote({ stale: false }, { shipping_methods: [{}] })).toBe(false)
    expect(needsRequote(null, { shipping_methods: [{}] })).toBe(false)
    expect(needsRequote({ stale: true }, null)).toBe(false)
  })
})

describe("checkoutErrorMessage", () => {
  it("bilinen kod sabit Türkçe metin", () => {
    expect(checkoutErrorMessage("payment_failed")).toMatch(/Ödeme alınamadı/)
    expect(checkoutErrorMessage("PAYMENT_CANCELED")).toMatch(/iptal edildi/)
  })

  it("bilinmeyen kodda genel metin; sorgu metni gösterilmez", () => {
    const evil = "<script>alert(1)</script> Kartınız bloke, 0850 arayın"
    expect(checkoutErrorMessage(evil)).toBe(GENERIC_CHECKOUT_ERROR)
    expect(checkoutErrorMessage("__proto__")).toBe(GENERIC_CHECKOUT_ERROR)
    expect(checkoutErrorMessage("toString")).toBe(GENERIC_CHECKOUT_ERROR)
  })

  it("kod yoksa null", () => {
    expect(checkoutErrorMessage(null)).toBeNull()
    expect(checkoutErrorMessage("  ")).toBeNull()
  })
})

describe("teslimat adları", () => {
  it("seçenek adı taşıyıcı ya da sabit süre içermez", () => {
    const cargo = deliveryOptionLabel({ sellers: [seller({ mode: "cargo" })] })
    expect(cargo.title).toBe("Kargo ile gönderim")
    expect(JSON.stringify(cargo)).not.toMatch(/Yurtiçi|MNG|iş günü|İş Günü/i)
    expect(deliveryOptionLabel(null).title).toBe("Kargo ile gönderim")
  })

  it("mağaza teslimatında mağazanın tahmini süresi yazılır", () => {
    const own = deliveryOptionLabel({ sellers: [seller({ mode: "seller", lead_days: 2 })] })
    expect(own.title).toBe("Mağaza teslimatı")
    expect(own.subtitle).toMatch(/tahmini 2 gün/)
    expect(deliveryOptionLabel({ sellers: [seller({ mode: "seller" }), seller({ mode: "cargo" })] }).title).toBe(
      "Kargo ve mağaza teslimatı"
    )
  })

  it("siparişin yöntem satırı nötr; mağaza teslimatı varsa ayrıntısı", () => {
    expect(orderShippingLabel(undefined)).toEqual({ title: "Kargo ve teslimat", detail: null })
    expect(orderShippingLabel([])).toEqual({ title: "Kargo ve teslimat", detail: null })
    expect(
      orderShippingLabel([
        { seller_name: "Mağaza A", province: "Ankara" },
        { seller_name: "Mağaza A", province: "Ankara" },
      ])
    ).toEqual({ title: "Kargo ve teslimat", detail: "Mağaza teslimatı: Mağaza A (Ankara)" })
  })
})
