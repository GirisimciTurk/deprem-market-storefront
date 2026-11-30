import { describe, expect, it } from "vitest"
import { render, screen } from "@testing-library/react"
import type { StoreRegion } from "types/store"
import AddressRegionFields from "./address-region-fields"

const region = {
  id: "reg_1",
  name: "Türkiye",
  currency_code: "try",
  countries: [{ id: "tr", iso_2: "tr", name: "Türkiye", display_name: "Türkiye" }],
} as unknown as StoreRegion

describe("adres il/ilçe alanları", () => {
  it("gobit'in büyük harfli 'TR' koduyla da il/ilçe seçimini gösterir ve kaydı seçili getirir", () => {
    render(
      <AddressRegionFields region={region} defaultCountryCode="TR" defaultCity="Ankara" defaultProvince="Çankaya" />
    )
    expect(screen.getByTestId("city-select")).toHaveValue("Ankara")
    expect(screen.getByTestId("province-select")).toHaveValue("Çankaya")
    expect(screen.queryByTestId("city-input")).toBeNull()
    expect(screen.getByTestId("country-select")).toHaveValue("tr")
  })

  it("listede olmayan il/ilçe boş başlar", () => {
    render(<AddressRegionFields region={region} defaultCountryCode="tr" defaultCity="ANKARA" defaultProvince="X" />)
    expect(screen.getByTestId("city-select")).toHaveValue("")
    expect(screen.getByTestId("province-select")).toHaveValue("")
  })
})
