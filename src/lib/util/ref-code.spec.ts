import { describe, expect, it } from "vitest"
import { REF_COOKIE, foldRefCode, isRefCode, refCodeFromCookies, refCookieOptions, validRefCode } from "./ref-code"

describe("ref-code", () => {
  it("folds and validates codes", () => {
    expect(foldRefCode("  ahmet-34 ")).toBe("AHMET-34")
    expect(isRefCode("ahmet-34")).toBe(true)
    expect(isRefCode("ab")).toBe(false)
    expect(isRefCode("a".repeat(21))).toBe(false)
    expect(isRefCode("AHMET_34")).toBe(false)
    // Türkçe "i" büyütülürken İ'ye dönmez: kod ASCII kalır.
    expect(foldRefCode("ist-1")).toBe("IST-1")
  })

  it("validRefCode returns the folded code or null", () => {
    expect(validRefCode("dt-ali")).toBe("DT-ALI")
    expect(validRefCode("x y z")).toBeNull()
    expect(validRefCode("")).toBeNull()
    expect(validRefCode(null)).toBeNull()
    expect(validRefCode(undefined)).toBeNull()
  })

  it("reads dt_ref from a cookie string", () => {
    expect(refCodeFromCookies(`a=1; ${REF_COOKIE}=AHMET-34; b=2`)).toBe("AHMET-34")
    expect(refCodeFromCookies(`${REF_COOKIE}=ahmet-34`)).toBe("AHMET-34")
    expect(refCodeFromCookies(`x${REF_COOKIE}=AHMET-34`)).toBeNull()
    expect(refCodeFromCookies(`${REF_COOKIE}=%E0%A4%A`)).toBeNull()
    expect(refCodeFromCookies(`${REF_COOKIE}=<script>`)).toBeNull()
    expect(refCodeFromCookies("")).toBeNull()
    expect(refCodeFromCookies(undefined)).toBeNull()
  })

  it("cookie lasts 30 days, is readable by the page and Lax", () => {
    const o = refCookieOptions()
    expect(o.maxAge).toBe(60 * 60 * 24 * 30)
    expect(o.httpOnly).toBe(false)
    expect(o.sameSite).toBe("lax")
    expect(o.path).toBe("/")
  })
})
