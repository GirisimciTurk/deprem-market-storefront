// @vitest-environment node
import { describe, expect, it } from "vitest"
import {
  FUNNEL_STEPS,
  buyerSourceLabel,
  dayLabel,
  dayLocative,
  isStatementMonth,
  istanbulMonth,
  kindLabel,
  monthLabel,
  nextStepHint,
  paymentMissing,
  pct,
  pendingWhen,
  referralClaimSettled,
  referralErrorMessage,
  stageLabel,
  stageStep,
  statementCsvHref,
  statementCsvResponse,
  statementMonths,
  tierProgress,
  whatsappShareUrl,
} from "./marketer"

describe("funnel stages", () => {
  it("labels every stage in Turkish", () => {
    expect(stageLabel("applied")).toBe("Başvurdu")
    expect(stageLabel("rejected")).toBe("Reddedildi")
    expect(stageLabel("product_listed")).toBe("Ürün yükledi")
    expect(stageLabel("active")).toBe("Aktif satıyor")
    expect(stageLabel("unknown")).toBe("unknown")
  })

  it("orders the steps, rejected outside", () => {
    expect(FUNNEL_STEPS).toHaveLength(6)
    expect(stageStep("applied")).toBe(1)
    expect(stageStep("product_listed")).toBe(4)
    expect(stageStep("active")).toBe(6)
    expect(stageStep("rejected")).toBe(0)
  })

  it("flags a store with products and no payment account", () => {
    expect(paymentMissing("product_listed", false)).toBe(true)
    expect(paymentMissing("product_listed", true)).toBe(false)
    expect(paymentMissing("approved", false)).toBe(false)
    expect(nextStepHint("product_listed", false)).toBe("Ödeme hesabı eksik — satış yapamaz")
    expect(nextStepHint("first_sale", false)).toBe("Ödeme hesabı eksik — yeni satış yapamaz")
    expect(nextStepHint("approved", false)).toMatch(/ödeme hesabı/)
    expect(nextStepHint("payment_ready", true)).toMatch(/ürün/)
    expect(nextStepHint("active", true)).toBe("")
  })
})

describe("labels", () => {
  it("kinds and buyer sources", () => {
    expect(kindLabel("seller")).toBe("Mağaza payı")
    expect(kindLabel("buyer")).toBe("Alıcı payı")
    expect(kindLabel("tier")).toBe("Kademe farkı")
    expect(kindLabel("bonus")).toBe("Prim")
    expect(buyerSourceLabel("account")).toBe("Hesaptan")
    expect(buyerSourceLabel("checkout")).toBe("Siparişte")
    expect(buyerSourceLabel("operator")).toBe("depremtek.com tarafından")
  })

  it("percent from basis points", () => {
    expect(pct(250)).toBe("%2,5")
    expect(pct(1000)).toBe("%10")
  })
})

describe("tierProgress", () => {
  const tiers = [
    { min_gmv: 0, rate_bps: 1000 },
    { min_gmv: 100_000_00, rate_bps: 1500 },
    { min_gmv: 500_000_00, rate_bps: 2000 },
  ]

  it("is null without tiers", () => {
    expect(
      tierProgress({ tiers: [], current_month_gmv: 5, current_tier_rate_bps: 0, next_tier: null })
    ).toBeNull()
    expect(
      tierProgress({ tiers: null, current_month_gmv: 5, current_tier_rate_bps: 0, next_tier: null })
    ).toBeNull()
  })

  it("measures progress towards the next threshold", () => {
    const p = tierProgress({ tiers, current_month_gmv: 25_000_00, current_tier_rate_bps: 1000, next_tier: tiers[1] })
    expect(p).toEqual({ top: false, gmv: 25_000_00, rateBps: 1000, next: tiers[1], remaining: 75_000_00, ratio: 0.25 })
  })

  it("clamps and reports the top tier", () => {
    expect(
      tierProgress({ tiers, current_month_gmv: 900_000_00, current_tier_rate_bps: 2000, next_tier: null })
    ).toEqual({ top: true, gmv: 900_000_00, rateBps: 2000 })
    const neg = tierProgress({ tiers, current_month_gmv: -10, current_tier_rate_bps: 0, next_tier: tiers[1] })
    expect(neg && !neg.top && neg.ratio).toBe(0)
  })
})

describe("dates", () => {
  it("formats months and Istanbul days with the right suffix", () => {
    expect(monthLabel("2026-12")).toBe("Aralık 2026")
    // 21:30 UTC is already the next day in Istanbul (UTC+3).
    expect(dayLabel("2026-12-11T21:30:00Z")).toBe("12 Aralık 2026")
    expect(dayLocative("2026-12-12T09:00:00Z")).toBe("12 Aralık'ta")
    expect(dayLocative("2027-04-03T09:00:00Z")).toBe("3 Nisan'da")
    expect(dayLocative("2027-09-05T09:00:00Z")).toBe("5 Eylül'de")
    expect(dayLocative("2027-07-05T09:00:00Z")).toBe("5 Temmuz'da")
    expect(dayLocative("2027-02-05T09:00:00Z")).toBe("5 Şubat'ta")
  })

  it("says when a pending earning settles", () => {
    expect(pendingWhen({ eligible_at: "2026-12-12T09:00:00Z" })).toBe("12 Aralık'ta kesinleşir")
    expect(pendingWhen({ eligible_at: null })).toBe("Teslimat bekleniyor")
  })

  it("lists statement months newest first", () => {
    expect(istanbulMonth(new Date("2026-11-30T22:00:00Z"))).toBe("2026-12")
    const ms = statementMonths("2026-02", ["2024-05", "bad"], 3)
    expect(ms).toEqual(["2026-02", "2026-01", "2025-12", "2024-05"])
  })
})

describe("sharing", () => {
  it("builds a wa.me link with the encoded text", () => {
    expect(whatsappShareUrl("Merhaba https://x.tr/satici-ol?ref=A-1")).toBe(
      "https://wa.me/?text=Merhaba%20https%3A%2F%2Fx.tr%2Fsatici-ol%3Fref%3DA-1"
    )
  })
})

describe("buyer referral", () => {
  it("maps statuses to Turkish messages", () => {
    expect(referralErrorMessage(404)).toMatch(/bulunamadı/)
    expect(referralErrorMessage(422)).toMatch(/geçersiz/)
    expect(referralErrorMessage(401)).toMatch(/giriş/)
    expect(referralErrorMessage(500)).toMatch(/kaydedilemedi/)
  })

  it("drops the cookie only on a final answer", () => {
    expect(referralClaimSettled(201)).toBe(true)
    expect(referralClaimSettled(200)).toBe(true)
    expect(referralClaimSettled(404)).toBe(true)
    expect(referralClaimSettled(422)).toBe(true)
    expect(referralClaimSettled(401)).toBe(false)
    expect(referralClaimSettled(500)).toBe(false)
  })
})

describe("statement CSV", () => {
  const login = "/tr/pazarlamaci/giris?redirect=%2Ftr%2Fpazarlamaci"

  it("validates the month", () => {
    expect(isStatementMonth("2026-11")).toBe(true)
    expect(isStatementMonth("2026-13")).toBe(false)
    expect(isStatementMonth("2026-1")).toBe(false)
    expect(isStatementMonth(null)).toBe(false)
    expect(statementCsvHref("2026-11")).toBe("/api/pazarlamaci/ekstre?month=2026-11")
  })

  it("redirects to sign-in without a session", () => {
    const r = statementCsvResponse(null, login)
    expect(r.status).toBe(303)
    expect(r.headers.get("Location")).toBe(login)
    const r2 = statementCsvResponse(new Response("{}", { status: 401 }), login)
    expect(r2.status).toBe(303)
  })

  it("rejects a bad month and hides upstream failures", async () => {
    expect(statementCsvResponse(null, login, { badMonth: true }).status).toBe(400)
    expect(statementCsvResponse(new Response("{}", { status: 422 }), login).status).toBe(400)
    const r = statementCsvResponse(new Response("boom", { status: 500 }), login)
    expect(r.status).toBe(502)
    expect(await r.text()).not.toContain("boom")
  })

  it("streams the file back with its name", async () => {
    const body = "﻿Ay;Sipariş\n2026-11;3\n"
    const upstream = new Response(body, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="pazarlamaci-ekstre-AHMET-2026-11.csv"',
        "Set-Cookie": "dtm_marketer_session=secret",
      },
    })
    const r = statementCsvResponse(upstream, login)
    expect(r.status).toBe(200)
    expect(r.headers.get("Content-Type")).toBe("text/csv; charset=utf-8")
    expect(r.headers.get("Content-Disposition")).toBe('attachment; filename="pazarlamaci-ekstre-AHMET-2026-11.csv"')
    expect(r.headers.get("Cache-Control")).toBe("private, no-store")
    expect(r.headers.get("Set-Cookie")).toBeNull()
    const bytes = new Uint8Array(await r.arrayBuffer())
    expect(new TextDecoder("utf-8", { ignoreBOM: true }).decode(bytes)).toBe(body)
  })
})
