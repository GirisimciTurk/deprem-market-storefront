"use client"

import { useEffect, useState } from "react"
import Script from "next/script"
import {
  CONSENT_RESOLVED_EVENT,
  analyticsAllowed,
  analyticsCookieNames,
  parseConsent,
  readConsent,
} from "@lib/util/cookie-consent"

// gtag ve GA'nın "ga-disable-<ID>" bayrağı window'da tutulur.
type GtagWindow = { gtag?: (...args: unknown[]) => void } & Record<string, unknown>

function safeLocalStorage(): Storage | null {
  try {
    return window.localStorage
  } catch {
    return null
  }
}

/** GA çerezlerini hem tam ana makineden hem üst alan adından siler. */
function clearAnalyticsCookies() {
  const host = window.location.hostname
  const parts = host.split(".")
  const domains = ["", host, parts.length > 1 ? `.${parts.slice(-2).join(".")}` : ""].filter(
    (d, i, all) => i === 0 || (d && all.indexOf(d) === i)
  )
  for (const name of analyticsCookieNames(document.cookie)) {
    for (const domain of domains) {
      document.cookie = `${name}=; Max-Age=0; path=/${domain ? `; domain=${domain}` : ""}`
    }
  }
}

/**
 * Google Analytics (gtag.js) — çerez onayına bağlı.
 *
 * Sunucu HTML'inde hiçbir izleme betiği yoktur: bileşen ilk boyamada null
 * döner, tarayıcıda yalnız ziyaretçi analitik çerezleri kabul ettiyse (bu
 * ziyarette ya da önceki bir ziyarette) gtag eklenir. Onay sonradan geri
 * çekilirse Consent Mode "denied" güncellemesi yapılır, ölçüm kapatılır ve
 * GA çerezleri silinir.
 */
export default function GoogleAnalytics({ measurementId }: { measurementId: string }) {
  const [allowed, setAllowed] = useState(false)

  useEffect(() => {
    setAllowed(analyticsAllowed(readConsent(safeLocalStorage())))

    const onResolved = (e: Event) => {
      const choice = parseConsent((e as CustomEvent).detail) ?? readConsent(safeLocalStorage())
      const w = window as unknown as GtagWindow
      if (analyticsAllowed(choice)) {
        // Aynı sayfada önce reddedip sonra kabul ettiyse betik zaten yüklü olabilir.
        w[`ga-disable-${measurementId}`] = false
        w.gtag?.("consent", "update", { analytics_storage: "granted" })
        setAllowed(true)
        return
      }
      w[`ga-disable-${measurementId}`] = true
      w.gtag?.("consent", "update", { analytics_storage: "denied" })
      clearAnalyticsCookies()
      setAllowed(false)
    }

    window.addEventListener(CONSENT_RESOLVED_EVENT, onResolved)
    return () => window.removeEventListener(CONSENT_RESOLVED_EVENT, onResolved)
  }, [measurementId])

  if (!allowed) return null

  return (
    <>
      {/* Consent Mode v2: reklam sinyalleri hep kapalı; analitik yalnız onayla. */}
      <Script id="google-analytics" strategy="afterInteractive">
        {`
          window.dataLayer = window.dataLayer || [];
          function gtag(){dataLayer.push(arguments);}
          window.gtag = gtag;
          window['ga-disable-${measurementId}'] = false;
          gtag('consent', 'default', {
            ad_storage: 'denied',
            ad_user_data: 'denied',
            ad_personalization: 'denied',
            analytics_storage: 'granted'
          });
          gtag('js', new Date());
          gtag('config', '${measurementId}');
        `}
      </Script>
      <Script
        src={`https://www.googletagmanager.com/gtag/js?id=${measurementId}`}
        strategy="afterInteractive"
      />
    </>
  )
}
