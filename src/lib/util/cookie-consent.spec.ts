import { describe, expect, it } from "vitest"
import {
  CONSENT_STORAGE_KEY,
  analyticsAllowed,
  analyticsCookieNames,
  parseConsent,
  readConsent,
  writeConsent,
} from "./cookie-consent"

const memory = (initial: Record<string, string> = {}) => {
  const data = { ...initial }
  return {
    data,
    getItem: (k: string) => (k in data ? data[k] : null),
    setItem: (k: string, v: string) => {
      data[k] = v
    },
  }
}

const throwing = {
  getItem: () => {
    throw new Error("SecurityError")
  },
  setItem: () => {
    throw new Error("QuotaExceeded")
  },
}

describe("çerez onayı", () => {
  it("yalnız bilinen kararları tanır", () => {
    expect(parseConsent("accepted")).toBe("accepted")
    expect(parseConsent("declined")).toBe("declined")
    expect(parseConsent("")).toBeNull()
    expect(parseConsent("yes")).toBeNull()
    expect(parseConsent(null)).toBeNull()
  })

  it("önceki ziyaretteki kararı depodan okur", () => {
    expect(readConsent(memory({ [CONSENT_STORAGE_KEY]: "accepted" }))).toBe("accepted")
    expect(readConsent(memory({ [CONSENT_STORAGE_KEY]: "declined" }))).toBe("declined")
    expect(readConsent(memory())).toBeNull()
  })

  it("depo erişilemezse karar yok sayılır (izleme yüklenmez)", () => {
    expect(readConsent(throwing)).toBeNull()
    expect(readConsent(null)).toBeNull()
    expect(analyticsAllowed(readConsent(throwing))).toBe(false)
  })

  it("kararı yazar; yazılamazsa false döner", () => {
    const store = memory()
    expect(writeConsent(store, "declined")).toBe(true)
    expect(store.data[CONSENT_STORAGE_KEY]).toBe("declined")
    expect(writeConsent(throwing, "accepted")).toBe(false)
    expect(writeConsent(undefined, "accepted")).toBe(false)
  })

  it("analitik yalnız açık kabulle çalışır", () => {
    expect(analyticsAllowed("accepted")).toBe(true)
    expect(analyticsAllowed("declined")).toBe(false)
    expect(analyticsAllowed(null)).toBe(false)
  })

  it("onay geri çekilince silinecek GA çerezlerini bulur", () => {
    expect(
      analyticsCookieNames("_ga=GA1.1.1; _ga_BY6LLHW7GJ=GS1; _gid=GA1; _gat_gtag=1; dm_cart=abc; _deprem=1")
    ).toEqual(["_ga", "_ga_BY6LLHW7GJ", "_gid", "_gat_gtag"])
    expect(analyticsCookieNames("")).toEqual([])
  })
})
