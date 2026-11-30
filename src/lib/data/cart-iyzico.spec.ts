import { beforeEach, describe, expect, it, vi } from "vitest"

vi.mock("next/cache", () => ({ revalidateTag: vi.fn() }))
vi.mock("next/headers", () => ({ headers: vi.fn(async () => new Headers({ "x-forwarded-for": "203.0.113.7" })) }))
vi.mock("next/navigation", () => ({ redirect: vi.fn() }))
vi.mock("./regions", () => ({ getRegion: vi.fn(), retrieveRegion: vi.fn() }))
vi.mock("./cookies", () => ({
  getAuthHeaders: vi.fn(async () => ({})),
  getCacheTag: vi.fn(async () => "carts"),
  getCartId: vi.fn(async () => "cart_1"),
  removeCartId: vi.fn(),
  rememberOrderToken: vi.fn(),
  setCartId: vi.fn(),
}))
vi.mock("@lib/gobit/client", () => ({
  GobitError: class GobitError extends Error {
    constructor(
      public status: number,
      public code: string,
      message: string
    ) {
      super(message)
    }
  },
  gobitData: vi.fn(async () => ({ id: "cart_1", total: 94990 })),
  gobitFetch: vi.fn(),
}))
const acceptCartAgreements = vi.fn()
vi.mock("@lib/gobit/agreements", () => ({ acceptCartAgreements: (...a: unknown[]) => acceptCartAgreements(...a) }))
const openIyzico = vi.fn()
const openedPayment = vi.fn()
const withdrawPayment = vi.fn()
vi.mock("@lib/gobit/cart", () => ({
  finishPayment: vi.fn(),
  openIyzico: (...a: unknown[]) => openIyzico(...a),
  openedPayment: () => openedPayment(),
  rememberPaymentChoice: vi.fn(),
  toCart: vi.fn(),
  toShippingOption: vi.fn(),
  withdrawPayment: (...a: unknown[]) => withdrawPayment(...a),
}))

import { GobitError } from "@lib/gobit/client"
import { openIyzicoPayment, withdrawFailedPayment } from "./cart"
import { PAYMENT_OPEN_FAILED } from "@lib/util/iyzico-payment"

// Testte kurulan GobitError: durum, kod ve metin.
const gobitError = (status: number, code: string, message: string) =>
  new (GobitError as unknown as new (s: number, c: string, m: string) => Error)(status, code, message)

const accepted = { pre_information: "pre-1", distance_sales: "mss-1" }

describe("openIyzicoPayment", () => {
  beforeEach(() => {
    acceptCartAgreements.mockReset().mockResolvedValue({ ok: true })
    openIyzico.mockReset()
  })

  it("önce belgelerin kabulü kaydedilir, sonra iyzico ödeme sayfasının adresi döner", async () => {
    const order: string[] = []
    acceptCartAgreements.mockImplementation(async () => (order.push("accept"), { ok: true }))
    openIyzico.mockImplementation(
      async () => (order.push("open"), { data: { payment_page_url: "http://127.0.0.1:9190/pay?token=t1" } })
    )
    await expect(openIyzicoPayment(accepted)).resolves.toEqual({
      payment_page_url: "http://127.0.0.1:9190/pay?token=t1",
    })
    expect(order).toEqual(["accept", "open"])
    expect(acceptCartAgreements).toHaveBeenCalledWith("cart_1", accepted, {})
    // Alışverişçinin IP'si iyzico'ya iletilir.
    expect(openIyzico.mock.calls[0][1]).toBe("203.0.113.7")
  })

  it("kabul kaydedilemezse ödeme açılmaz; belge değişikliği bildirilir", async () => {
    acceptCartAgreements.mockResolvedValue({ ok: false, error: "Sepet değişti", agreementsChanged: true })
    await expect(openIyzicoPayment(accepted)).resolves.toEqual({ error: "Sepet değişti", agreements_changed: true })
    expect(openIyzico).not.toHaveBeenCalled()
  })

  it("satıcının ödeme hesabı eksikse gobit'in Türkçe metni gösterilir", async () => {
    const message =
      "Yerel Test Satıcı mağazasının ödeme hesabı henüz tamamlanmadı; bu mağazanın ürünleri şu an satın alınamıyor."
    openIyzico.mockRejectedValue(gobitError(409, "depremtek_conflict", message))
    await expect(openIyzicoPayment(accepted)).resolves.toEqual({ error: message })
  })

  it("İngilizce iç hata ve beklenmeyen hata genel Türkçe metne çevrilir", async () => {
    openIyzico.mockRejectedValue(gobitError(502, "iyzico_session_failed", "iyzico did not open"))
    await expect(openIyzicoPayment(accepted)).resolves.toEqual({ error: PAYMENT_OPEN_FAILED })
    openIyzico.mockRejectedValue(new Error("boom"))
    await expect(openIyzicoPayment(accepted)).resolves.toEqual({ error: PAYMENT_OPEN_FAILED })
  })

  it("ödeme sayfası adresi yoksa ya da http(s) değilse yönlendirilmez", async () => {
    openIyzico.mockResolvedValue({ data: {} })
    await expect(openIyzicoPayment(accepted)).resolves.toEqual({ error: PAYMENT_OPEN_FAILED })
    openIyzico.mockResolvedValue({ data: { payment_page_url: "javascript:alert(1)" } })
    await expect(openIyzicoPayment(accepted)).resolves.toEqual({ error: PAYMENT_OPEN_FAILED })
  })
})

describe("withdrawFailedPayment", () => {
  beforeEach(() => {
    openedPayment.mockReset()
    withdrawPayment.mockReset()
  })

  it("reddedilen ödeme geri çekilir (sonraki deneme yeni sayfa açar)", async () => {
    openedPayment.mockResolvedValue({ sessionId: "paycol_1" })
    await withdrawFailedPayment("paycol_1")
    expect(withdrawPayment).toHaveBeenCalledTimes(1)
  })

  it("dönüşte adı geçen oturum çerezdekinden başkaysa dokunulmaz", async () => {
    openedPayment.mockResolvedValue({ sessionId: "paycol_2" })
    await withdrawFailedPayment("paycol_1")
    expect(withdrawPayment).not.toHaveBeenCalled()
  })

  it("açık ödeme yoksa bir şey yapılmaz", async () => {
    openedPayment.mockResolvedValue(undefined)
    await withdrawFailedPayment("paycol_1")
    expect(withdrawPayment).not.toHaveBeenCalled()
  })
})
