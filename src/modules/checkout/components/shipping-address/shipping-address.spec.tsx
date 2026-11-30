import { describe, expect, it, vi } from "vitest"
import { fireEvent, render, screen } from "@testing-library/react"
import type { StoreCart, StoreCustomer } from "types/store"
import ShippingAddress from "./index"

const region = {
  id: "reg_1",
  name: "Türkiye",
  currency_code: "try",
  countries: [{ id: "tr", iso_2: "tr", name: "Türkiye", display_name: "Türkiye" }],
}

const saved = (o: Record<string, unknown>) => ({
  id: "addr_1",
  first_name: "Deniz",
  last_name: "Alıcı",
  address_1: "Atatürk Cad. 1",
  postal_code: "06000",
  // gobit'in döndüğü gibi büyük harf
  country_code: "TR",
  city: "Ankara",
  province: "Çankaya",
  phone: "0555 123 45 67",
  ...o,
})

const setup = (address: Record<string, unknown>) => {
  const customer = { id: "c1", email: "d@test", first_name: "Deniz", addresses: [address] } as unknown as StoreCustomer
  const cart = { id: "cart_1", region, email: "d@test" } as unknown as StoreCart
  const submit = vi.fn()
  render(
    <form onSubmit={(e) => (e.preventDefault(), submit())}>
      <ShippingAddress customer={customer} cart={cart} checked onChange={() => {}} />
    </form>
  )
  HTMLFormElement.prototype.requestSubmit = function () {
    submit()
  }

  return submit
}

describe("kayıtlı adres seçimi", () => {
  it("büyük harfli 'TR' kayıtlı adres bölgede listelenir", () => {
    setup(saved({}))
    expect(screen.getAllByTestId("saved-address-card")).toHaveLength(1)
  })

  it("telefonu eksik adres otomatik gönderilmez, form tamamlanmak üzere açılır", () => {
    const submit = setup(saved({ phone: "" }))
    fireEvent.click(screen.getByTestId("saved-address-card"))
    expect(submit).not.toHaveBeenCalled()
    expect(screen.getByTestId("incomplete-address-note")).toHaveTextContent("telefon")
    // TR kayıtta il/ilçe seçimleri (serbest metin değil) dolu gelir.
    expect(screen.getByTestId("shipping-city-select")).toHaveValue("Ankara")
    expect(screen.getByTestId("shipping-province-select")).toHaveValue("Çankaya")
    expect(screen.getByTestId("shipping-phone-input")).toBeRequired()
  })

  it("il/ilçesi geçersiz adres de formu açar", () => {
    const submit = setup(saved({ province: "Kadıköy" }))
    fireEvent.click(screen.getByTestId("saved-address-card"))
    expect(submit).not.toHaveBeenCalled()
    expect(screen.getByTestId("incomplete-address-note")).toHaveTextContent("il/ilçe")
  })

  it("eksiksiz adres seçilince gönderilir", () => {
    const submit = setup(saved({}))
    fireEvent.click(screen.getByTestId("saved-address-card"))
    expect(submit).toHaveBeenCalled()
  })
})

describe("yeni adres formu (kayıtlı adres yok)", () => {
  it("bölgenin tek ülkesi Türkiye ön-seçili gelir, il/ilçe seçimleri hemen görünür", () => {
    const customer = { id: "c1", email: "d@test", first_name: "Deniz", addresses: [] } as unknown as StoreCustomer
    const cart = { id: "cart_1", region, email: "d@test" } as unknown as StoreCart
    render(
      <form>
        <ShippingAddress customer={customer} cart={cart} checked onChange={() => {}} />
      </form>
    )
    const country = screen.getByTestId("shipping-country-select")
    expect(country).toHaveValue("tr")
    expect(country).toHaveAccessibleName("Ülke")
    expect(screen.getByTestId("shipping-city-select")).toBeInTheDocument()
    expect(screen.getByTestId("shipping-province-select")).toBeInTheDocument()
    expect(screen.queryByText("Country")).not.toBeInTheDocument()
  })
})
