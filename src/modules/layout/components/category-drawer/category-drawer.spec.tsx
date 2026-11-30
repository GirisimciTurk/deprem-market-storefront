import { afterEach, describe, expect, it, vi } from "vitest"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"

vi.mock("next/navigation", () => ({
  useParams: () => ({ countryCode: "tr" }),
  usePathname: () => "/tr",
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
}))

vi.mock("next-intl", () => ({
  useTranslations: () => {
    const t = (key: string) => key
    t.rich = (key: string) => key
    return t
  },
  useLocale: () => "tr",
}))

vi.mock("../locale-switcher", () => ({ default: () => null }))
vi.mock("../country-select", () => ({ default: () => null }))

import CategoryDrawer, { VENDOR_PANEL_URL } from "./index"

afterEach(cleanup)

describe("menü", () => {
  it("satıcı girişini en üstte satıcı paneline bağlar", async () => {
    render(<CategoryDrawer regions={null} />)
    fireEvent.click(screen.getByTestId("category-drawer-button"))
    const link = await screen.findByTestId("drawer-vendor-signin-link")
    expect(link).toHaveAttribute("href", VENDOR_PANEL_URL)
    expect(link).toHaveTextContent("vendorSignIn")
    const panel = screen.getByTestId("category-drawer-panel")
    const links = panel.querySelectorAll("a")
    expect(links[0]).toBe(link)
  })

  it("satıcı girişinin hemen altında pazarlamacı girişi vardır", async () => {
    render(<CategoryDrawer regions={null} />)
    fireEvent.click(screen.getByTestId("category-drawer-button"))
    const link = await screen.findByTestId("drawer-marketer-signin-link")
    expect(link.getAttribute("href")).toMatch(/\/pazarlamaci\/giris$/)
    expect(link).toHaveTextContent("marketerSignIn")
    const links = screen.getByTestId("category-drawer-panel").querySelectorAll("a")
    expect(links[1]).toBe(link)
  })

  it("canlıda satıcı paneli alan adını kullanır", () => {
    expect(VENDOR_PANEL_URL).toMatch(/^https?:\/\//)
  })
})
