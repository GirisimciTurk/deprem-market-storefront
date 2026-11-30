import { describe, expect, it, vi } from "vitest"
import { render, screen } from "@testing-library/react"

let search = "step=payment"
vi.mock("next/navigation", () => ({
  usePathname: () => "/tr/checkout",
  useRouter: () => ({ push: vi.fn() }),
  useSearchParams: () => new URLSearchParams(search),
}))
vi.mock("next-intl", () => ({ useTranslations: () => (key: string) => key }))
vi.mock("@lib/data/cart", () => ({ initiatePaymentSession: vi.fn() }))
// Sağlayıcı kartları bu testin konusu değil.
vi.mock("@modules/checkout/components/payment-container", () => ({
  default: ({ paymentProviderId }: { paymentProviderId: string }) => <div>{paymentProviderId}</div>,
}))

import Payment from "./index"
import type { StoreCart } from "types/store"

const cart = { id: "cart_1", total: 1000, shipping_methods: [] } as unknown as StoreCart

describe("ödeme adımı", () => {
  it("yöntem yoksa '0' yazmaz, açıklama gösterir", () => {
    search = "step=payment"
    const { container } = render(<Payment cart={cart} availablePaymentMethods={[]} />)
    expect(screen.getByTestId("no-payment-methods")).toHaveTextContent("Şu anda kullanılabilir ödeme yöntemi yok")
    const zeroText = Array.from(container.querySelectorAll("*")).some((el) =>
      Array.from(el.childNodes).some((n) => n.nodeType === Node.TEXT_NODE && n.textContent?.trim() === "0")
    )
    expect(zeroText).toBe(false)
    expect(screen.getByTestId("submit-payment-button")).toBeDisabled()
  })

  it("?error= metnini olduğu gibi göstermez", () => {
    search = "step=payment&error=" + encodeURIComponent("Kartınız bloke, 0850 000 00 00 arayın")
    render(<Payment cart={cart} availablePaymentMethods={[{ id: "iyzico" }]} />)
    const box = screen.getByTestId("payment-method-error-message")
    expect(box).not.toHaveTextContent("0850")
    expect(box).toHaveTextContent("Ödeme tamamlanamadı")
  })

  it("bilinen hata kodunu Türkçe metne çevirir", () => {
    search = "step=payment&error=payment_canceled"
    render(<Payment cart={cart} availablePaymentMethods={[{ id: "iyzico" }]} />)
    expect(screen.getByTestId("payment-method-error-message")).toHaveTextContent("Ödeme iptal edildi")
  })
})
