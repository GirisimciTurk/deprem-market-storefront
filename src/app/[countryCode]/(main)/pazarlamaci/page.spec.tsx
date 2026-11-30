import { afterEach, describe, expect, it, vi } from "vitest"
import { render, screen, within, cleanup } from "@testing-library/react"
import MarketerPanelPage from "./page"

const statement = vi.fn()
const funnel = vi.fn()
vi.mock("@lib/data/marketer", () => ({
  retrieveMarketerStatement: () => statement(),
  retrieveMarketerFunnel: () => funnel(),
  marketerSignOut: vi.fn(),
}))
vi.mock("next/navigation", () => ({
  useParams: () => ({ countryCode: "tr" }),
  redirect: (to: string) => {
    throw new Error(`redirect:${to}`)
  },
}))

const marketer = {
  id: "mk_1",
  email: "saha@example.com",
  name: "Saha",
  ref_code: "SAHA-07",
  rate_bps: 2000,
  link_months: 12,
  active: true,
  invite_url: "https://depremtek.market/tr/firma-ol?ref=SAHA-07",
  buyer_invite_url: "https://depremtek.market/tr/account?ref=SAHA-07",
}

const program = {
  activation_threshold: 1_000_000,
  activation_bonus: 50_000,
  tiers: [
    { min_gmv: 0, rate_bps: 2000 },
    { min_gmv: 10_000_000, rate_bps: 2500 },
  ],
  buyer_rate_bps: 1000,
  buyer_link_months: 12,
  updated_at: "2026-11-01T00:00:00Z",
  current_month: "2026-11",
  current_month_gmv: 2_500_000,
  current_tier_rate_bps: 2000,
  next_tier: { min_gmv: 10_000_000, rate_bps: 2500 },
}

const full = {
  settled: 120_00,
  pending: 30_00,
  paid: 100_00,
  balance: 20_00,
  months: [
    {
      month: "2026-11",
      orders: 3,
      commission: 600_00,
      earned: 150_00,
      settled: 120_00,
      gmv: 25_000_00,
      tier_rate_bps: 2000,
      seller_earned: 120_00,
      tier_top_up: 0,
      buyer_earned: 30_00,
      bonus: 0,
    },
  ],
  sellers: [
    {
      seller_id: "sel_1",
      name: "Afet Market",
      handle: "afet-market",
      source: "application",
      rate_bps: null,
      linked_at: "2026-10-01T00:00:00Z",
      expires_at: "2027-10-01T00:00:00Z",
      orders: 3,
      earned: 120_00,
    },
  ],
  payments: [{ id: "p1", amount: 100_00, note: "Ekim", created_at: "2026-11-05T09:00:00Z" }],
  seller_earned: 120_00,
  tier_top_up: 0,
  buyer_earned: 30_00,
  bonus: 0,
  bonuses: [],
  buyers: [
    {
      label: "a***@firma.com",
      source: "checkout",
      linked_at: "2026-11-02T00:00:00Z",
      expires_at: "2027-11-02T00:00:00Z",
      in_force: true,
      orders: 1,
      earned: 30_00,
    },
  ],
  program,
  pending_items: [
    {
      display_id: 1042,
      seller_name: "Afet Market",
      kind: "seller",
      earned: 20_00,
      eligible_at: "2026-12-12T09:00:00Z",
      stage: "return_window",
      created_at: "2026-11-20T09:00:00Z",
    },
    {
      display_id: 1043,
      seller_name: "Afet Market",
      kind: "buyer",
      earned: 10_00,
      eligible_at: null,
      stage: "awaiting_delivery",
      created_at: "2026-11-25T09:00:00Z",
    },
  ],
}

const rows = [
  {
    application_id: "app_1",
    seller_id: "sel_1",
    name: "Afet Market",
    applied_at: "2026-09-20T00:00:00Z",
    linked_until: "2027-10-01T00:00:00Z",
    stage: "product_listed",
    payment_ready: false,
    products: 4,
    first_sale_at: null,
    last_sale_at: null,
    sales_30d: 0,
  },
  {
    application_id: "app_2",
    seller_id: null,
    name: "Reddedilen Ltd",
    applied_at: "2026-09-21T00:00:00Z",
    linked_until: null,
    stage: "rejected",
    payment_ready: false,
    products: 0,
    first_sale_at: null,
    last_sale_at: null,
    sales_30d: 0,
  },
]

const renderPage = async () => render(await MarketerPanelPage({ params: Promise.resolve({ countryCode: "tr" }) }))
const section = (name: string) => screen.getByRole("heading", { name: new RegExp(name) }).closest("section")!

describe("MarketerPanelPage", () => {
  afterEach(cleanup)

  it("redirects to sign-in without a session", async () => {
    statement.mockResolvedValue(null)
    funnel.mockResolvedValue(null)
    await expect(MarketerPanelPage({ params: Promise.resolve({ countryCode: "tr" }) })).rejects.toThrow(
      "redirect:/tr/pazarlamaci/giris?redirect=%2Ftr%2Fpazarlamaci"
    )
  })

  it("shows every section with the marketer's data", async () => {
    statement.mockResolvedValue({ marketer, statement: full })
    funnel.mockResolvedValue(rows)
    await renderPage()

    expect(screen.getByDisplayValue(marketer.invite_url)).toBeInTheDocument()
    expect(screen.getByDisplayValue(marketer.buyer_invite_url)).toBeInTheDocument()
    expect(screen.getAllByRole("link", { name: "WhatsApp'ta paylaş" })[0].getAttribute("href")).toMatch(
      /^https:\/\/wa\.me\/\?text=.*firma-ol%3Fref%3DSAHA-07/
    )

    const stores = section("Mağazalarım")
    expect(within(stores).getByText("Ödeme hesabı eksik — satış yapamaz")).toBeInTheDocument()
    expect(within(stores).getByText("Reddedildi")).toBeInTheDocument()
    expect(within(stores).getByText(/kazancınız 120 TL/)).toBeInTheDocument()

    const pending = section("Bekleyen kazançlar")
    expect(within(pending).getByText("12 Aralık'ta kesinleşir")).toBeInTheDocument()
    expect(within(pending).getByText("Teslimat bekleniyor")).toBeInTheDocument()
    expect(within(pending).getByText("Alıcı payı")).toBeInTheDocument()

    const tier = section("Kademe")
    expect(within(tier).getByRole("progressbar")).toHaveAttribute("aria-valuenow", "25")

    expect(screen.getByText(/Mağaza 10.000 TL kesinleşmiş satışa ulaşınca 500 TL prim/)).toBeInTheDocument()

    const months = section("Aylık hak ediş")
    expect(within(months).getAllByRole("link", { name: "Ekstreyi indir (Excel)" })[0]).toHaveAttribute(
      "href",
      "/api/pazarlamaci/ekstre?month=2026-11"
    )

    const buyers = section("Alıcılarım")
    expect(within(buyers).getByText("a***@firma.com")).toBeInTheDocument()
    expect(within(buyers).getByText("Siparişte")).toBeInTheDocument()

    expect(section("Ödemeler")).toBeInTheDocument()
  })

  it("hides the tier section without tiers and shows empty states", async () => {
    statement.mockResolvedValue({
      marketer,
      statement: {
        ...full,
        months: [],
        payments: [],
        buyers: [],
        pending_items: [],
        bonuses: [],
        program: { ...program, tiers: [], activation_bonus: 0, next_tier: null },
      },
    })
    funnel.mockResolvedValue([])
    await renderPage()

    expect(screen.queryByRole("heading", { name: "Kademe" })).toBeNull()
    expect(screen.queryByRole("heading", { name: "Primler" })).toBeNull()
    expect(screen.getByText("Henüz mağaza getirmediniz — satıcı davet bağlantınızı paylaşın.")).toBeInTheDocument()
    expect(screen.getByText(/Henüz size bağlı alıcı yok/)).toBeInTheDocument()
    expect(screen.queryByRole("heading", { name: "Ödemeler" })).toBeNull()
  })
})
