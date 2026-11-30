import { describe, expect, it } from "vitest"
import { shownPaymentMethods } from "./payment-methods"

describe("shownPaymentMethods", () => {
  it("ödeme adımında yalnız iyzico gösterilir; PayTR, hediye kartı, puan ve cüzdan gösterilmez", () => {
    expect(shownPaymentMethods(["gift_card", "iyzico", "loyalty_points", "manual", "store_credit", "paytr"])).toEqual([
      { id: "iyzico", is_enabled: true },
    ])
  })

  it("iyzico açık değilse liste boştur", () => {
    expect(shownPaymentMethods(["paytr", "manual"])).toEqual([])
    expect(shownPaymentMethods(null)).toEqual([])
  })

  it("tekrarlanan kimliği bir kez gösterir", () => {
    expect(shownPaymentMethods(["iyzico", "iyzico"])).toHaveLength(1)
  })
})
