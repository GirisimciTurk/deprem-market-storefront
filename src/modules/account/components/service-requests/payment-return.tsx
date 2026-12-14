"use client"

import { useEffect, useRef, useState } from "react"
import { useRouter } from "next/navigation"
import { verifyServicePayment } from "@lib/data/service-requests"
import {
  RETURN_BANNER,
  type ServicePaymentOutcome,
  outcomeOf,
  servicePaymentReturnOf,
} from "@lib/util/service-payment"

const TONE: Record<ServicePaymentOutcome, string> = {
  success: "bg-green-50 border-green-200 text-green-800",
  pending: "bg-amber-50 border-amber-200 text-amber-800",
  failed: "bg-red-50 border-red-200 text-red-800",
}

/**
 * Hizmet ödemesinin iyzico dönüşü. gobit tarayıcıyı
 * ?odeme=success|pending|failed&talep=<id>&session=<sid> ile buraya gönderir;
 * ödeme bir kez doğrulanır, sonuç bildirilir, adres temizlenir ve talepler
 * yeniden yüklenir.
 */
export default function ServicePaymentReturnBanner() {
  const router = useRouter()
  const started = useRef(false)
  const [view, setView] = useState<"idle" | "working" | ServicePaymentOutcome>("idle")

  useEffect(() => {
    if (started.current) return
    started.current = true
    const ret = servicePaymentReturnOf(new URLSearchParams(window.location.search))
    if (!ret) return
    setView("working")
    verifyServicePayment(ret.talep, ret.session)
      .catch(() => ({ outcome: null }))
      .then((res) => {
        setView(outcomeOf(res.outcome, ret.status))
        // Yenilemede doğrulama tekrarlanmasın.
        const url = new URL(window.location.href)
        for (const k of ["odeme", "talep", "session"]) url.searchParams.delete(k)
        window.history.replaceState(window.history.state, "", url.pathname + url.search + url.hash)
        router.refresh()
      })
  }, [router])

  if (view === "idle") return null

  if (view === "working") {
    return (
      <div
        className="flex items-center gap-3 border rounded-xl px-4 py-3 bg-ui-bg-subtle border-ui-border-base"
        role="status"
      >
        <div className="animate-spin h-5 w-5 border-2 border-brand-500 border-t-transparent rounded-full" />
        <p className="text-xs text-ui-fg-base font-semibold">
          Ödemeniz doğrulanıyor… Lütfen sayfayı kapatmayın ve yeniden ödeme yapmayın.
        </p>
      </div>
    )
  }

  const b = RETURN_BANNER[view]
  return (
    <div className={`border rounded-xl px-4 py-3 ${TONE[view]}`} role="status" data-testid={`service-payment-${view}`}>
      <p className="font-bold text-sm">{b.title}</p>
      <p className="text-xs mt-0.5">{b.text}</p>
    </div>
  )
}
