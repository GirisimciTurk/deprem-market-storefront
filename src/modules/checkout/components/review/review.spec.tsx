import { beforeEach, describe, expect, it, vi } from "vitest"
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react"

const refresh = vi.fn()
vi.mock("next/navigation", () => ({
  usePathname: () => "/tr/checkout",
  useParams: () => ({ countryCode: "tr" }),
  useRouter: () => ({ push: vi.fn(), refresh }),
  useSearchParams: () => new URLSearchParams("step=review"),
}))
const getCartAgreements = vi.fn()
vi.mock("next-intl", () => ({ useTranslations: () => (key: string) => key }))
vi.mock("@lib/data/agreements", () => ({ getCartAgreements: () => getCartAgreements() }))
const openIyzicoPayment = vi.fn()
vi.mock("@lib/data/cart", () => ({
  openIyzicoPayment: (...a: unknown[]) => openIyzicoPayment(...a),
  placeOrder: vi.fn(),
}))
const assign = vi.fn()

import Review from "./index"
import type { StoreCart } from "types/store"
import { AGREEMENTS_CHANGED_MESSAGE } from "@lib/util/agreements"

const docs = (suffix: string) => [
  {
    kind: "pre_information",
    title: "Ön Bilgilendirme Formu",
    version: "2026-11-30",
    content_hash: `pre-${suffix}`,
    body: `<h2>Ön Bilgilendirme Formu</h2><p>Toplam ${suffix}</p>`,
  },
  {
    kind: "distance_sales",
    title: "Mesafeli Satış Sözleşmesi",
    version: "2026-11-30",
    content_hash: `mss-${suffix}`,
    body: `<h2>Mesafeli Satış Sözleşmesi</h2><p>Toplam ${suffix}</p>`,
  },
]

const cart = (quantity = 1) =>
  ({
    id: "cart_1",
    email: "a@b.test",
    total: 20000 * quantity,
    items: [{ id: "li_1", variant_id: "v1", quantity, unit_price: 20000, total: 20000 * quantity }],
    shipping_address: { first_name: "Deniz", city: "Konya", province: "Selçuklu", country_code: "tr" },
    billing_address: { first_name: "Deniz", city: "Konya", province: "Selçuklu", country_code: "tr" },
    shipping_methods: [{ id: "sm_1", shipping_option_id: "so_1", amount: 0 }],
    payment_collection: { payment_sessions: [{ provider_id: "iyzico" }] },
  }) as unknown as StoreCart

describe("inceleme adımı: sözleşme onayı", () => {
  beforeEach(() => {
    getCartAgreements.mockReset()
    openIyzicoPayment.mockReset()
    refresh.mockReset()
    assign.mockReset()
    Object.defineProperty(window, "location", { configurable: true, value: { ...window.location, assign } })
  })

  it("sepete göre düzenlenen iki belgeyi gösterir; onay kutusu işaretlenmeden ödeme kapalı", async () => {
    getCartAgreements.mockResolvedValue({ agreements: docs("1") })
    render(<Review cart={cart()} />)

    const button = screen.getByTestId("submit-order-button")
    expect(button).toBeDisabled()
    await screen.findByTestId("agreement-pre_information")
    expect(screen.getByTestId("agreement-distance_sales")).toBeInTheDocument()
    expect(screen.getByTestId("agreement-pre_information")).toHaveAttribute("open")
    expect(screen.getByTestId("agreement-pre_information")).toHaveTextContent("Toplam 1")

    expect(screen.getByTestId("submit-order-button")).toBeDisabled()
    const box = screen.getByLabelText("Ön Bilgilendirme Formu'nu ve Mesafeli Satış Sözleşmesi'ni okudum, onaylıyorum.")
    fireEvent.click(box)
    expect(screen.getByTestId("submit-order-button")).toBeEnabled()
    fireEvent.click(box)
    expect(screen.getByTestId("submit-order-button")).toBeDisabled()
  })

  it("KVKK yalnız bilgilendirmedir: onay kutusu yok, tek zorunlu kutu sözleşmelerin", async () => {
    getCartAgreements.mockResolvedValue({ agreements: docs("1") })
    render(<Review cart={cart()} />)
    await screen.findByTestId("agreement-pre_information")

    expect(screen.getAllByRole("checkbox")).toHaveLength(1)
    const kvkk = screen.getByTestId("kvkk-notice")
    expect(kvkk).toHaveTextContent("Kişisel verileriniz KVKK Aydınlatma Metni kapsamında işlenir.")
    expect(kvkk.querySelector("a")).toHaveAttribute("href", "/tr/kvkk")
    expect(kvkk.querySelector("input")).toBeNull()
  })

  it("gösterilen metnin özetleriyle ödeme açılır", async () => {
    getCartAgreements.mockResolvedValue({ agreements: docs("1") })
    openIyzicoPayment.mockResolvedValue({ payment_page_url: "https://pay.test/?token=tok" })
    render(<Review cart={cart()} />)
    await screen.findByTestId("agreement-pre_information")
    fireEvent.click(screen.getByRole("checkbox"))
    await act(async () => {
      fireEvent.click(screen.getByTestId("submit-order-button"))
    })
    expect(openIyzicoPayment).toHaveBeenCalledWith({ pre_information: "pre-1", distance_sales: "mss-1" })
    // Tarayıcı iyzico'nun ödeme sayfasına tam sayfa gider; gömülü çerçeve yok.
    expect(assign).toHaveBeenCalledWith("https://pay.test/?token=tok")
    expect(document.querySelector("iframe")).toBeNull()
  })

  it("ödeme düğmesi iyzico'yu söyler; açılış hatası inceleme adımında gösterilir", async () => {
    const message =
      "Yerel Test Satıcı mağazasının ödeme hesabı henüz tamamlanmadı; bu mağazanın ürünleri şu an satın alınamıyor."
    getCartAgreements.mockResolvedValue({ agreements: docs("1") })
    openIyzicoPayment.mockResolvedValue({ error: message })
    render(<Review cart={cart()} />)
    await screen.findByTestId("agreement-pre_information")
    expect(screen.getByTestId("submit-order-button")).toHaveTextContent("Ödemeye geç (iyzico)")
    fireEvent.click(screen.getByRole("checkbox"))
    await act(async () => {
      fireEvent.click(screen.getByTestId("submit-order-button"))
    })
    expect(await screen.findByTestId("iyzico-payment-error-message")).toHaveTextContent(message)
    expect(assign).not.toHaveBeenCalled()
    expect(screen.getByTestId("submit-order-button")).toBeEnabled()
  })

  it("409: belgeler yeniden okunup gösterilir, onay kalkar, ödeme açılmaz", async () => {
    getCartAgreements.mockResolvedValueOnce({ agreements: docs("1") }).mockResolvedValue({ agreements: docs("2") })
    openIyzicoPayment.mockResolvedValue({ error: AGREEMENTS_CHANGED_MESSAGE, agreements_changed: true })
    render(<Review cart={cart()} />)
    await screen.findByTestId("agreement-pre_information")
    fireEvent.click(screen.getByRole("checkbox"))
    await act(async () => {
      fireEvent.click(screen.getByTestId("submit-order-button"))
    })

    expect(await screen.findByTestId("agreements-changed-notice")).toHaveTextContent(AGREEMENTS_CHANGED_MESSAGE)
    await waitFor(() => expect(screen.getByTestId("agreement-pre_information")).toHaveTextContent("Toplam 2"))
    expect(getCartAgreements).toHaveBeenCalledTimes(2)
    expect(refresh).toHaveBeenCalled()
    expect(screen.getByRole("checkbox")).not.toBeChecked()
    expect(screen.getByTestId("submit-order-button")).toBeDisabled()
    expect(assign).not.toHaveBeenCalled()
  })

  it("sepet değişince belgeler yeniden okunur; eski özetlerle ödeme açılamaz", async () => {
    let resolveSecond: (v: unknown) => void = () => {}
    getCartAgreements
      .mockResolvedValueOnce({ agreements: docs("1") })
      .mockReturnValueOnce(new Promise((r) => (resolveSecond = r)))
    const { rerender } = render(<Review cart={cart(1)} />)
    await screen.findByTestId("agreement-pre_information")
    fireEvent.click(screen.getByRole("checkbox"))
    expect(screen.getByTestId("submit-order-button")).toBeEnabled()

    rerender(<Review cart={cart(2)} />)
    // Yeni metin gelene kadar onay ve ödeme kapalı, eski metin gösterilmez.
    expect(screen.getByTestId("submit-order-button")).toBeDisabled()
    expect(screen.queryByTestId("agreement-pre_information")).toBeNull()
    expect(screen.getByTestId("agreements-changed-notice")).toHaveTextContent(AGREEMENTS_CHANGED_MESSAGE)

    await act(async () => resolveSecond({ agreements: docs("2") }))
    expect(screen.getByTestId("agreement-pre_information")).toHaveTextContent("Toplam 2")
    expect(screen.getByRole("checkbox")).not.toBeChecked()
    fireEvent.click(screen.getByRole("checkbox"))
    openIyzicoPayment.mockResolvedValue({ payment_page_url: "https://pay.test/?token=tok" })
    await act(async () => {
      fireEvent.click(screen.getByTestId("submit-order-button"))
    })
    expect(openIyzicoPayment).toHaveBeenCalledWith({ pre_information: "pre-2", distance_sales: "mss-2" })
  })

  it("belgeler okunamazsa hata gösterilir, ödeme kapalı kalır", async () => {
    getCartAgreements.mockResolvedValue({ error: "yüklenemedi" })
    render(<Review cart={cart()} />)
    expect(await screen.findByTestId("agreements-load-error")).toHaveTextContent("yüklenemedi")
    expect(screen.getByRole("checkbox")).toBeDisabled()
    expect(screen.getByTestId("submit-order-button")).toBeDisabled()
  })
})
