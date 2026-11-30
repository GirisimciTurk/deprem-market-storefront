import { afterEach, describe, expect, it } from "vitest"
import { act, cleanup, render } from "@testing-library/react"
import GoogleAnalytics from "./index"
import { CONSENT_RESOLVED_EVENT, CONSENT_STORAGE_KEY } from "@lib/util/cookie-consent"

const gtagScripts = () => document.querySelectorAll('script[src*="googletagmanager.com/gtag/js"]')

afterEach(() => {
  cleanup()
  localStorage.clear()
  document.querySelectorAll("script").forEach((s) => s.remove())
})

describe("onaya bağlı Google Analytics", () => {
  it("karar yoksa gtag yüklenmez", async () => {
    render(<GoogleAnalytics measurementId="G-TEST" />)
    await act(async () => {})
    expect(gtagScripts()).toHaveLength(0)
  })

  it("reddedildiyse gtag yüklenmez", async () => {
    localStorage.setItem(CONSENT_STORAGE_KEY, "declined")
    render(<GoogleAnalytics measurementId="G-TEST" />)
    await act(async () => {})
    expect(gtagScripts()).toHaveLength(0)
  })

  it("önceki ziyarette kabul edildiyse gtag yüklenir", async () => {
    localStorage.setItem(CONSENT_STORAGE_KEY, "accepted")
    render(<GoogleAnalytics measurementId="G-TEST" />)
    await act(async () => {})
    expect(gtagScripts()).toHaveLength(1)
  })

  // next/script aynı src'yi modül önbelleğiyle bir kez yükler: her test ayrı kimlik.
  it("bantta kabul edilince gtag o anda yüklenir", async () => {
    render(<GoogleAnalytics measurementId="G-TEST2" />)
    await act(async () => {})
    expect(gtagScripts()).toHaveLength(0)
    await act(async () => {
      window.dispatchEvent(new CustomEvent(CONSENT_RESOLVED_EVENT, { detail: "accepted" }))
    })
    expect(gtagScripts()).toHaveLength(1)
  })

  it("onay geri çekilince ölçüm kapatılır ve GA çerezleri silinir", async () => {
    localStorage.setItem(CONSENT_STORAGE_KEY, "accepted")
    document.cookie = "_ga=GA1.1.123; path=/"
    render(<GoogleAnalytics measurementId="G-TEST3" />)
    await act(async () => {})
    await act(async () => {
      window.dispatchEvent(new CustomEvent(CONSENT_RESOLVED_EVENT, { detail: "declined" }))
    })
    expect((window as unknown as Record<string, unknown>)["ga-disable-G-TEST3"]).toBe(true)
    expect(document.cookie).not.toContain("_ga=")
  })
})
