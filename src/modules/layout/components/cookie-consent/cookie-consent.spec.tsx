import { afterEach, describe, expect, it, vi } from "vitest"
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react"

vi.mock("next/navigation", () => ({
  useParams: () => ({ countryCode: "tr" }),
}))

vi.mock("next-intl", () => ({
  useTranslations: () => {
    const t = (key: string) => key
    t.rich = (key: string) => key
    return t
  },
}))

import CookieConsent from "./index"
import { CONSENT_OPEN_EVENT, CONSENT_RESOLVED_EVENT, CONSENT_STORAGE_KEY } from "@lib/util/cookie-consent"

afterEach(() => {
  cleanup()
  localStorage.clear()
  vi.useRealTimers()
})

describe("çerez bandı", () => {
  it("karar yoksa gösterilir; Reddet kararı saklar ve olayla bildirir", async () => {
    vi.useFakeTimers()
    const seen: unknown[] = []
    const onResolved = (e: Event) => seen.push((e as CustomEvent).detail)
    window.addEventListener(CONSENT_RESOLVED_EVENT, onResolved)
    render(<CookieConsent />)
    await act(async () => {
      vi.advanceTimersByTime(1300)
    })
    fireEvent.click(screen.getByText("decline"))
    expect(localStorage.getItem(CONSENT_STORAGE_KEY)).toBe("declined")
    expect(seen).toEqual(["declined"])
    expect(screen.queryByText("accept")).not.toBeInTheDocument()
    window.removeEventListener(CONSENT_RESOLVED_EVENT, onResolved)
  })

  it("önceki karar varsa gösterilmez; Çerez tercihleri ile mevcut kararla yeniden açılır", async () => {
    localStorage.setItem(CONSENT_STORAGE_KEY, "accepted")
    render(<CookieConsent />)
    expect(screen.queryByText("accept")).not.toBeInTheDocument()
    await act(async () => {
      window.dispatchEvent(new CustomEvent(CONSENT_OPEN_EVENT))
    })
    expect(screen.getByTestId("cookie-consent-current")).toHaveTextContent("currentAccepted")
    fireEvent.click(screen.getByText("decline"))
    expect(localStorage.getItem(CONSENT_STORAGE_KEY)).toBe("declined")
  })
})
