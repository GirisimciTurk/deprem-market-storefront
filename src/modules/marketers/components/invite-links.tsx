"use client"

import { useEffect, useRef, useState } from "react"
import { whatsappShareUrl } from "@lib/util/marketer"

type Invite = { title: string; hint: string; url: string; message: string; file: string }

/** Davet bağlantıları: kopyala, WhatsApp'ta paylaş, QR göster (QR tarayıcıda çizilir). */
export default function InviteLinks({ invites }: { invites: Invite[] }) {
  return (
    <div className="grid gap-4 small:grid-cols-2">
      {invites.map((i) => (
        <InviteCard key={i.url} invite={i} />
      ))}
    </div>
  )
}

function InviteCard({ invite }: { invite: Invite }) {
  const [copied, setCopied] = useState(false)
  const [showQr, setShowQr] = useState(false)
  const [qrError, setQrError] = useState(false)
  const canvas = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    if (!showQr || !canvas.current) return
    let live = true
    import("qrcode")
      .then((QR) => QR.toCanvas(canvas.current!, invite.url, { width: 240, margin: 2, errorCorrectionLevel: "M" }))
      .catch(() => live && setQrError(true))
    return () => {
      live = false
    }
  }, [showQr, invite.url])

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(invite.url)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      /* pano kapalı: bağlantı alanından seçilir */
    }
  }

  const btn =
    "flex-1 rounded-lg px-3 py-2.5 text-center text-xs font-bold transition-colors min-h-[40px] inline-flex items-center justify-center"

  return (
    <div className="rounded-xl border border-ui-border-base bg-ui-bg-subtle p-4 space-y-3">
      <div>
        <h3 className="text-sm font-bold text-ui-fg-base">{invite.title}</h3>
        <p className="text-[11px] text-ui-fg-muted">{invite.hint}</p>
      </div>
      <input
        readOnly
        value={invite.url}
        onFocus={(e) => e.currentTarget.select()}
        aria-label={invite.title}
        className="w-full rounded-lg border border-ui-border-base bg-white px-3 py-2 font-mono text-xs"
      />
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={copy} className={`${btn} bg-brand-600 text-white hover:bg-brand-700`}>
          {copied ? "Kopyalandı" : "Kopyala"}
        </button>
        <a
          href={whatsappShareUrl(invite.message)}
          target="_blank"
          rel="noopener noreferrer"
          className={`${btn} bg-[#25D366] text-white hover:brightness-95`}
        >
          WhatsApp&apos;ta paylaş
        </a>
        <button
          type="button"
          onClick={() => setShowQr((v) => !v)}
          aria-expanded={showQr}
          className={`${btn} border border-ui-border-base bg-white text-ui-fg-base hover:bg-ui-bg-base-hover`}
        >
          {showQr ? "QR'ı gizle" : "QR göster"}
        </button>
      </div>
      {showQr && (
        <div className="flex flex-col items-center gap-2 rounded-lg bg-white p-3">
          {qrError ? (
            <p className="text-xs text-red-600">QR kod çizilemedi.</p>
          ) : (
            <>
              <canvas ref={canvas} aria-label={`${invite.title} QR kodu`} className="h-60 w-60" />
              <button
                type="button"
                onClick={() => {
                  const a = document.createElement("a")
                  a.href = canvas.current?.toDataURL("image/png") ?? ""
                  a.download = invite.file
                  a.click()
                }}
                className="text-xs font-semibold text-brand-600 hover:underline"
              >
                QR'ı indir (PNG)
              </button>
            </>
          )}
        </div>
      )}
    </div>
  )
}
