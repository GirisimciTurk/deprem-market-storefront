import { beforeEach, describe, expect, it, vi } from "vitest"
import { fireEvent, render, screen, waitFor } from "@testing-library/react"

vi.mock("next/navigation", () => ({
  useParams: () => ({ countryCode: "tr" }),
}))

vi.mock("@lib/data/newsletter", () => ({
  subscribeNewsletter: vi.fn(async () => ({ success: true, error: null })),
}))

import NewsletterSignup from "./index"
import { subscribeNewsletter } from "@lib/data/newsletter"

const mockSubscribe = vi.mocked(subscribeNewsletter)

describe("bülten kaydı", () => {
  beforeEach(() => mockSubscribe.mockClear())

  it("ticari ileti onayı işaretsiz gelir ve KVKK bağlantısı gösterilir", () => {
    render(<NewsletterSignup />)
    expect(screen.getByTestId("newsletter-consent")).not.toBeChecked()
    expect(screen.getByRole("link", { name: "KVKK Aydınlatma Metni" })).toHaveAttribute("href", "/tr/kvkk")
  })

  it("onay işaretlenmeden abone etmez", async () => {
    render(<NewsletterSignup />)
    fireEvent.change(screen.getByLabelText("E-posta adresiniz"), { target: { value: "a@b.co" } })
    fireEvent.click(screen.getByRole("button", { name: "Abone Ol" }))
    expect(await screen.findByRole("alert")).toHaveTextContent("ticari elektronik ileti onayını")
    expect(mockSubscribe).not.toHaveBeenCalled()
  })

  it("onay işaretlenince abone eder", async () => {
    render(<NewsletterSignup />)
    fireEvent.change(screen.getByLabelText("E-posta adresiniz"), { target: { value: "a@b.co" } })
    fireEvent.click(screen.getByTestId("newsletter-consent"))
    fireEvent.click(screen.getByRole("button", { name: "Abone Ol" }))
    await waitFor(() => expect(mockSubscribe).toHaveBeenCalledWith("a@b.co"))
    expect(await screen.findByRole("status")).toHaveTextContent("Kaydınız alındı")
  })
})
