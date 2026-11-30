import React from "react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import MarketerReferralCard from "./index"

const claim = vi.fn()
const link = vi.fn()
vi.mock("@lib/data/marketer-referral", () => ({
  claimMarketerReferral: () => claim(),
  linkMarketerReferral: (code: string) => link(code),
}))

const referral = {
  marketer_name: "Ahmet Yılmaz",
  ref_code: "AHMET-34",
  source: "account" as const,
  linked_at: "2026-11-30T09:00:00Z",
  expires_at: "2027-11-30T09:00:00Z",
}

const clearCookie = () => {
  document.cookie = "dt_ref=; max-age=0; path=/"
}

describe("MarketerReferralCard", () => {
  beforeEach(() => {
    claim.mockReset().mockResolvedValue(null)
    link.mockReset()
    clearCookie()
  })
  afterEach(clearCookie)

  it("shows the current link", () => {
    render(<MarketerReferralCard initial={referral} />)
    expect(screen.getByText("Ahmet Yılmaz")).toBeInTheDocument()
    expect(screen.getByText(/30 Kasım 2027 tarihine kadar/)).toBeInTheDocument()
    expect(claim).not.toHaveBeenCalled()
  })

  it("claims the cookie's code once on mount", async () => {
    document.cookie = "dt_ref=AHMET-34; path=/"
    claim.mockResolvedValue(referral)
    render(<MarketerReferralCard initial={null} />)
    await waitFor(() => expect(screen.getByText("Ahmet Yılmaz")).toBeInTheDocument())
    expect(claim).toHaveBeenCalledTimes(1)
  })

  it("shows the Turkish error for an unknown code", async () => {
    link.mockResolvedValue({ error: "Bu kodla etkin bir pazarlamacı bulunamadı. Kodu kontrol edin." })
    render(<MarketerReferralCard initial={null} />)
    fireEvent.change(screen.getByLabelText("Pazarlamacı kodu"), { target: { value: "yok-kod" } })
    fireEvent.click(screen.getByRole("button", { name: "Kaydet" }))
    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent("bulunamadı"))
    expect(link).toHaveBeenCalledWith("YOK-KOD")
  })

  it("links with a typed code", async () => {
    link.mockResolvedValue({ referral: { ...referral, created: true } })
    render(<MarketerReferralCard initial={null} />)
    fireEvent.change(screen.getByLabelText("Pazarlamacı kodu"), { target: { value: "ahmet-34" } })
    fireEvent.click(screen.getByRole("button", { name: "Kaydet" }))
    await waitFor(() => expect(screen.getByText("Ahmet Yılmaz")).toBeInTheDocument())
  })
})
