import { describe, expect, it } from "vitest"
import {
  escrowText,
  isPaidStatus,
  isServicePhase,
  outcomeOf,
  paymentMethodOf,
  paymentStatusLabel,
  paymentStatusOf,
  servicePaymentReturnOf,
} from "./service-payment"

describe("ödeme kaydı eşlemesi", () => {
  it("durumu ve yöntemi tanır, bilinmeyeni güvenli varsayar", () => {
    expect(paymentStatusOf("approved")).toBe("approved")
    expect(paymentStatusOf("refunded")).toBe("refunded")
    expect(paymentStatusOf("paid")).toBe("paid")
    expect(paymentStatusOf(undefined)).toBe("paid")
    expect(paymentMethodOf("iyzico")).toBe("iyzico")
    expect(paymentMethodOf("manual")).toBe("manual")
    expect(paymentMethodOf("paytr")).toBe("manual")
  })

  it("iade edilen ödenmiş sayılmaz", () => {
    expect(isPaidStatus("paid")).toBe(true)
    expect(isPaidStatus("approved")).toBe(true)
    expect(isPaidStatus("refunded")).toBe(false)
  })

  it("aşama adını doğrular", () => {
    expect(isServicePhase("deposit")).toBe(true)
    expect(isServicePhase("kapora")).toBe(false)
  })
})

describe("paymentStatusLabel", () => {
  it("kart ödemesini emanet/aktarım durumuyla, manueli kayıt olarak gösterir", () => {
    expect(paymentStatusLabel({ method: "iyzico", status: "paid" })).toEqual({
      label: "Kartla ödendi · iyzico'da güvende",
      tone: "held",
    })
    expect(paymentStatusLabel({ method: "iyzico", status: "approved" }).label).toContain("firmaya aktarıldı")
    expect(paymentStatusLabel({ method: "iyzico", status: "refunded" }).label).toBe("İade edildi")
    expect(paymentStatusLabel({ method: "manual", status: "paid" }).label).toContain("manuel kayıt")
  })
})

describe("escrowText", () => {
  it("kart ödemesi yoksa bir şey söylemez", () => {
    expect(escrowText("none")).toBeNull()
    expect(escrowText(undefined)).toBeNull()
  })

  it("aktarım hatasını müşteriye 'aktarılıyor' diye gösterir", () => {
    expect(escrowText("failed")).toBe(escrowText("releasing"))
  })

  it("iptal süresinin bitişini yazar", () => {
    expect(escrowText("waiting_window", "2026-12-28T10:00:00Z")).toContain("2026")
    expect(escrowText("waiting_window", "geçersiz")).toBe("İş tamamlandı. İptal/iade süresi dolunca ödeme firmaya aktarılacak.")
  })
})

describe("servicePaymentReturnOf", () => {
  it("talep ve oturum varsa dönüşü okur", () => {
    expect(servicePaymentReturnOf(new URLSearchParams("odeme=success&talep=r1&session=s1"))).toEqual({
      status: "success",
      talep: "r1",
      session: "s1",
    })
    expect(servicePaymentReturnOf(new URLSearchParams("odeme=fail&talep=r1&session=s1"))?.status).toBe("failed")
    expect(servicePaymentReturnOf(new URLSearchParams("odeme=x&talep=r1&session=s1"))?.status).toBe("unknown")
  })

  it("talep ya da oturum eksikse null", () => {
    expect(servicePaymentReturnOf(new URLSearchParams("odeme=success&talep=r1"))).toBeNull()
    expect(servicePaymentReturnOf(new URLSearchParams("odeme=success&session=s1"))).toBeNull()
    expect(servicePaymentReturnOf(new URLSearchParams(""))).toBeNull()
  })
})

describe("outcomeOf", () => {
  it("doğrulamanın sonucunu esas alır", () => {
    expect(outcomeOf("success", "failed")).toBe("success")
    expect(outcomeOf("failed", "success")).toBe("failed")
  })

  it("doğrulanamazsa başarı söylemez", () => {
    expect(outcomeOf(null, "success")).toBe("pending")
    expect(outcomeOf(null, "unknown")).toBe("pending")
    expect(outcomeOf(null, "failed")).toBe("failed")
  })
})
