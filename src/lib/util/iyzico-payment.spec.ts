import { describe, expect, it } from "vitest"
import {
  IYZICO_PAGE_REUSE_MS,
  PAYMENT_CART_CHANGED,
  PAYMENT_OPEN_FAILED,
  RESULT_MAX_ATTEMPTS,
  nextResultStep,
  paymentOpenErrorMessage,
  retryDelay,
  returnStatusOf,
  reusablePayment,
  safePaymentPageUrl,
} from "./iyzico-payment"

describe("paymentOpenErrorMessage", () => {
  it("pazaryerinin Türkçe reddini olduğu gibi gösterir", () => {
    const message =
      "Yerel Test Satıcı mağazasının ödeme hesabı henüz tamamlanmadı; bu mağazanın ürünleri şu an satın alınamıyor."
    expect(paymentOpenErrorMessage({ status: 409, code: "depremtek_conflict", message })).toBe(message)
    expect(paymentOpenErrorMessage({ status: 422, code: "depremtek_invalid", message })).toBe(message)
  })

  it("sepet değişikliğini sabit metne çevirir", () => {
    for (const code of ["checkout_workflow_total_mismatch", "checkout_workflow_cart_changed", "iyzico_amount_mismatch"]) {
      expect(paymentOpenErrorMessage({ status: 409, code, message: "the basket totals 1 but the payment asks 2" })).toBe(
        PAYMENT_CART_CHANGED
      )
    }
  })

  it("İngilizce iç ayrıntıyı ve sunucu hatasını göstermez", () => {
    expect(
      paymentOpenErrorMessage({ status: 422, code: "iyzico_basket_invalid", message: "the basket of cart x is empty" })
    ).toBe(PAYMENT_OPEN_FAILED)
    expect(paymentOpenErrorMessage({ status: 503, code: "iyzico_call_failed", message: "Bağlantı koptu" })).toBe(
      PAYMENT_OPEN_FAILED
    )
    expect(paymentOpenErrorMessage({})).toBe(PAYMENT_OPEN_FAILED)
  })
})

describe("safePaymentPageUrl", () => {
  it("yalnız http(s) adresini kabul eder", () => {
    expect(safePaymentPageUrl("https://sandbox-cpp.iyzipay.com?token=abc&lang=tr")).toBe(
      "https://sandbox-cpp.iyzipay.com/?token=abc&lang=tr"
    )
    expect(safePaymentPageUrl("http://127.0.0.1:9190/pay?token=abc")).toBe("http://127.0.0.1:9190/pay?token=abc")
    expect(safePaymentPageUrl("javascript:alert(1)")).toBeNull()
    expect(safePaymentPageUrl("/pay")).toBeNull()
    expect(safePaymentPageUrl(undefined)).toBeNull()
  })
})

describe("reusablePayment", () => {
  const now = 1_000_000_000
  const kept = {
    cartId: "cart_1",
    providerId: "iyzico",
    total: 94990,
    openedAt: now - 60_000,
    data: { payment_page_url: "https://pay.test/?token=t" },
  }
  const cart = { id: "cart_1", total: 94990 }

  it("aynı sepet ve toplamla yakın zamanda açılmış sayfayı yeniden gösterir", () => {
    expect(reusablePayment(kept, cart, now)).toBe(true)
  })

  it("başka sepet, toplam, sağlayıcı ya da eskimiş sayfa yeniden açılır", () => {
    expect(reusablePayment(kept, { id: "cart_2", total: 94990 }, now)).toBe(false)
    expect(reusablePayment(kept, { id: "cart_1", total: 1 }, now)).toBe(false)
    expect(reusablePayment({ ...kept, providerId: "paytr" }, cart, now)).toBe(false)
    expect(reusablePayment({ ...kept, openedAt: now - IYZICO_PAGE_REUSE_MS }, cart, now)).toBe(false)
    expect(reusablePayment({ ...kept, openedAt: undefined }, cart, now)).toBe(false)
    expect(reusablePayment({ ...kept, data: {} }, cart, now)).toBe(false)
    expect(reusablePayment(undefined, cart, now)).toBe(false)
  })
})

describe("returnStatusOf", () => {
  it("gobit'in dönüş durumlarını okur", () => {
    expect(returnStatusOf("success")).toBe("success")
    expect(returnStatusOf("pending")).toBe("pending")
    expect(returnStatusOf("failed")).toBe("failed")
    expect(returnStatusOf("fail")).toBe("failed")
    expect(returnStatusOf("ok")).toBe("unknown")
    expect(returnStatusOf(null)).toBe("unknown")
  })
})

describe("nextResultStep", () => {
  const order = { order: { order_id: "order_1" } }

  it("başarı yalnız sipariş bulununca: her durumda siparişe gidilir", () => {
    for (const s of ["success", "pending", "failed", "unknown"] as const) {
      expect(nextResultStep(s, order, 0)).toEqual({ kind: "order", orderId: "order_1" })
    }
  })

  it("başarı/beklemede: gobit beklemesini isterse yeniden denenir, sonra 'doğrulanıyor'", () => {
    const step = nextResultStep("success", { wait: 2 }, 0)
    expect(step.kind).toBe("retry")
    expect(nextResultStep("pending", { wait: 2 }, RESULT_MAX_ATTEMPTS - 2).kind).toBe("retry")
    expect(nextResultStep("pending", { wait: 2 }, RESULT_MAX_ATTEMPTS - 1)).toEqual({ kind: "verifying" })
    expect(nextResultStep("success", { wait: 2 }, RESULT_MAX_ATTEMPTS - 1)).toEqual({ kind: "verifying" })
  })

  it("asla başarı uydurmaz: deneme bitince sipariş yoksa başarı denmez", () => {
    for (let attempt = 0; attempt < RESULT_MAX_ATTEMPTS + 2; attempt++) {
      for (const outcome of [{ wait: 1 }, { refused: "gone" as const }, { refused: "other" as const }]) {
        expect(nextResultStep("success", outcome, attempt).kind).not.toBe("order")
      }
    }
  })

  it("ödeme reddedildiyse sepet korunur (failed)", () => {
    expect(nextResultStep("failed", { wait: 2 }, 0)).toEqual({ kind: "failed" })
    expect(nextResultStep("failed", { refused: "declined" }, 0)).toEqual({ kind: "failed" })
    expect(nextResultStep("failed", { refused: "gone" }, 0)).toEqual({ kind: "failed" })
    expect(nextResultStep("failed", { refused: "other" }, 0)).toEqual({ kind: "failed" })
    expect(nextResultStep("success", { refused: "declined" }, 0)).toEqual({ kind: "failed" })
  })

  it("sepet/ödeme kaydı yok ve sipariş bulunamadı: 'alınmış olabilir', yeniden ödeme önerilmez", () => {
    expect(nextResultStep("success", { refused: "gone" }, 0)).toEqual({ kind: "maybe_paid" })
    expect(nextResultStep("pending", { refused: "gone" }, 0)).toEqual({ kind: "maybe_paid" })
    expect(nextResultStep("unknown", { refused: "gone" }, 0)).toEqual({ kind: "maybe_paid" })
  })

  it("geçici hata önce yeniden denenir, sürerse 'alınmış olabilir'", () => {
    expect(nextResultStep("success", { refused: "other" }, 0).kind).toBe("retry")
    expect(nextResultStep("success", { refused: "other" }, RESULT_MAX_ATTEMPTS - 1)).toEqual({ kind: "maybe_paid" })
  })

  it("bekleme 2–8 sn arasında kalır ve denemeyle artar", () => {
    expect(retryDelay(0, 0)).toBe(2000)
    expect(retryDelay(2, 3)).toBeGreaterThan(retryDelay(2, 0))
    expect(retryDelay(60, 0)).toBe(8000)
  })
})
