"use client"

import { useEffect, useState } from "react"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import { finishPayment, withdrawFailedPayment } from "@lib/data/cart"
import {
  type CompletionOutcome,
  type ResultStep,
  type ReturnStatus,
  nextResultStep,
  returnStatusOf,
} from "@lib/util/iyzico-payment"

type View = "working" | Exclude<ResultStep["kind"], "order" | "retry">

/**
 * iyzico ödeme dönüşü (gobit'in IYZICO_SUCCESS_URL / IYZICO_FAILURE_URL hedefi).
 *
 * gobit iyzico'nun bildirimini aldıktan sonra tarayıcıyı buraya
 * ?status=success|pending|failed&session=… ile gönderir; ödeme alındıysa
 * sepeti kendisi de tamamlamıştır (ADR 0438). Bu sayfa sepeti açık ödemenin
 * tamamlama sırrıyla (HttpOnly çerez) tamamlar — tamamlanmış sepet aynı
 * siparişi verir — ve sipariş onay sayfasına gider. Başarı yalnız sipariş
 * bulunduğunda söylenir; sepet ya da ödeme kaydı kaybolmuş ama sipariş
 * bulunamamışsa ikinci bir ödeme önerilmez.
 */
export default function OdemeSonucPage() {
  const [status, setStatus] = useState<ReturnStatus>("unknown")
  const [view, setView] = useState<View>("working")

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const returned = returnStatusOf(params.get("status"))
    const session = params.get("session")
    setStatus(returned)

    let stopped = false
    let timer: ReturnType<typeof setTimeout> | undefined
    const run = async (attempt: number) => {
      const outcome: CompletionOutcome = await finishPayment().catch(() => ({ refused: "other" as const }))
      if (stopped) return
      const step = nextResultStep(returned, outcome, attempt)
      switch (step.kind) {
        case "order": {
          const cc = window.location.pathname.split("/")[1] || "tr"
          window.location.replace(`/${cc}/order/${encodeURIComponent(step.orderId)}/confirmed`)
          return
        }
        case "retry":
          timer = setTimeout(() => run(attempt + 1), step.afterMs)
          return
        case "failed":
          // Sonraki deneme yeni bir ödeme sayfası açsın; sepet korunur.
          await withdrawFailedPayment(session).catch(() => {})
          if (!stopped) setView("failed")
          return
        default:
          setView(step.kind)
      }
    }
    run(0)

    return () => {
      stopped = true
      if (timer) clearTimeout(timer)
    }
  }, [])

  if (view === "working") {
    return (
      <div className="content-container py-24 flex flex-col items-center justify-center text-center" role="status">
        <div className="animate-spin h-8 w-8 border-2 border-brand-500 border-t-transparent rounded-full mb-4" />
        <p className="text-gray-700 font-semibold">
          {status === "pending" ? "Ödemeniz doğrulanıyor…" : "Ödeme sonucu işleniyor…"}
        </p>
        <p className="text-gray-500 text-sm mt-2">Lütfen bu sayfayı kapatmayın ve yeniden ödeme yapmayın.</p>
      </div>
    )
  }

  if (view === "verifying") {
    return (
      <Result
        tone="wait"
        title="Ödemeniz doğrulanıyor"
        text="Ödemeniz iyzico tarafından doğrulanıyor; bu birkaç dakika sürebilir. Doğrulama tamamlanınca siparişiniz oluşur ve size e-posta gönderilir. Lütfen yeniden ödeme yapmayın; siparişinizin durumunu Siparişlerim sayfasından takip edebilirsiniz."
        primary={{ href: "/account/orders", label: "Siparişlerim" }}
      />
    )
  }

  if (view === "maybe_paid") {
    return (
      <Result
        tone="wait"
        title="Siparişinizi kontrol edin"
        text="Ödemeniz alınmış olabilir; siparişlerim sayfasını ve e-postanızı kontrol edin. Siparişiniz görünmüyorsa yeniden ödeme yapmadan önce bizimle iletişime geçin."
        primary={{ href: "/account/orders", label: "Siparişlerim" }}
        secondary={{ href: "/iletisim", label: "İletişim" }}
      />
    )
  }

  if (view === "failed") {
    return (
      <Result
        tone="fail"
        title="Ödeme tamamlanamadı"
        text="Ödemeniz alınamadı veya iptal edildi. Sepetiniz korundu; ödeme adımına dönüp tekrar deneyebilirsiniz."
        primary={{ href: "/checkout?step=review", label: "Ödeme adımına dön" }}
        secondary={{ href: "/cart", label: "Sepete Dön" }}
      />
    )
  }

  return null
}

function Result({
  tone,
  title,
  text,
  primary,
  secondary,
}: {
  tone: "wait" | "fail"
  title: string
  text: string
  primary: { href: string; label: string }
  secondary?: { href: string; label: string }
}) {
  return (
    <div
      className="content-container py-20 flex flex-col items-center justify-center text-center max-w-xl mx-auto"
      data-testid={`payment-result-${tone}`}
    >
      <div
        className={`w-16 h-16 rounded-full flex items-center justify-center mb-5 ${
          tone === "fail" ? "bg-red-100 text-red-600" : "bg-amber-100 text-amber-600"
        }`}
      >
        {tone === "fail" ? (
          <svg className="w-9 h-9" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} aria-hidden>
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        ) : (
          <svg className="w-9 h-9" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} aria-hidden>
            <circle cx="12" cy="12" r="9" />
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 7v5l3 2" />
          </svg>
        )}
      </div>
      <h1 className="text-2xl font-bold text-gray-900 mb-2">{title}</h1>
      <p className="text-gray-600 mb-8">{text}</p>
      <div className="flex flex-col sm:flex-row gap-3">
        <LocalizedClientLink
          href={primary.href}
          className="bg-brand-600 hover:bg-brand-700 text-white font-semibold px-6 py-3 rounded-lg transition-colors"
        >
          {primary.label}
        </LocalizedClientLink>
        {secondary && (
          <LocalizedClientLink
            href={secondary.href}
            className="border border-gray-300 hover:bg-gray-50 text-gray-700 font-semibold px-6 py-3 rounded-lg transition-colors"
          >
            {secondary.label}
          </LocalizedClientLink>
        )}
      </div>
    </div>
  )
}
