import { beforeEach, describe, expect, it, vi } from "vitest"

vi.mock("server-only", () => ({}))
const requestHeaders = new Map<string, string>()
vi.mock("next/headers", () => ({
  headers: async () => ({ get: (k: string) => requestHeaders.get(k.toLowerCase()) ?? null }),
}))
const gobitData = vi.fn()
vi.mock("@lib/gobit/client", () => {
  class GobitError extends Error {
    constructor(
      public status: number,
      public code: string,
      message: string
    ) {
      super(message)
    }
  }
  return { GobitError, gobitData: (...a: unknown[]) => gobitData(...a) }
})

import { GobitError } from "@lib/gobit/client"

const gobitError = (status: number) => new GobitError(status, "code", "mesaj")
import { acceptCartAgreements } from "./agreements"
import { AGREEMENTS_ACCEPT_FAILED_MESSAGE, AGREEMENTS_CHANGED_MESSAGE } from "@lib/util/agreements"

const hashes = { pre_information: "a".repeat(64), distance_sales: "b".repeat(64) }

describe("ödeme öncesi sözleşme kabulü", () => {
  beforeEach(() => {
    gobitData.mockReset()
    requestHeaders.clear()
  })

  it("gösterilen özetleri alışverişçinin adresi ve tarayıcısıyla yazar", async () => {
    requestHeaders.set("x-forwarded-for", "203.0.113.7, 10.0.0.1")
    requestHeaders.set("user-agent", "Test Tarayıcı")
    gobitData.mockResolvedValue([])
    const out = await acceptCartAgreements("cart_1", hashes, { cookie: "gobit_session=x" })
    expect(out).toEqual({ ok: true })
    expect(gobitData).toHaveBeenCalledWith("/store/v1/dtm/carts/cart_1/agreements", {
      method: "POST",
      headers: { cookie: "gobit_session=x" },
      body: { accepted: hashes, ip: "203.0.113.7", user_agent: "Test Tarayıcı" },
    })
  })

  it("409: ödeme açılmaz, belgeler yeniden gösterilir", async () => {
    gobitData.mockRejectedValue(gobitError(409))
    expect(await acceptCartAgreements("cart_1", hashes, {})).toEqual({
      ok: false,
      agreementsChanged: true,
      error: AGREEMENTS_CHANGED_MESSAGE,
    })
  })

  it("başka bir hata: ödeme açılmaz, Türkçe hata", async () => {
    gobitData.mockRejectedValue(gobitError(500))
    expect(await acceptCartAgreements("cart_1", hashes, {})).toEqual({
      ok: false,
      agreementsChanged: false,
      error: AGREEMENTS_ACCEPT_FAILED_MESSAGE,
    })
    gobitData.mockRejectedValue(new TypeError("fetch failed"))
    expect((await acceptCartAgreements("cart_1", hashes, {})).ok).toBe(false)
  })

  it("özetlerden biri eksikse istek gönderilmez", async () => {
    const out = await acceptCartAgreements("cart_1", { pre_information: hashes.pre_information }, {})
    expect(out.ok).toBe(false)
    expect(gobitData).not.toHaveBeenCalled()
  })
})
