"use client"

import { useEffect, useRef, useState, useTransition } from "react"
import {
  type BuyerReferral,
  claimMarketerReferral,
  linkMarketerReferral,
} from "@lib/data/marketer-referral"
import { dayLabel } from "@lib/util/marketer"
import { refCodeFromCookies } from "@lib/util/ref-code"

/**
 * Hesap sayfasındaki "Kurumsal referans kodu" kartı: müşteri bir pazarlamacıya
 * bağlıysa kimin olduğu ve ne zamana kadar; değilse kodu girme formu.
 * Pazarlamacı bağlantısıyla (?ref=KOD) gelinmişse kod (dt_ref çerezi) sayfa
 * açılınca bir kez gönderilir.
 */
export default function MarketerReferralCard({ initial }: { initial: BuyerReferral | null }) {
  const [referral, setReferral] = useState<BuyerReferral | null>(initial)
  const [code, setCode] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()
  const claimed = useRef(false)

  useEffect(() => {
    if (claimed.current || !refCodeFromCookies(document.cookie)) return
    claimed.current = true
    claimMarketerReferral()
      .then((r) => r && setReferral(r))
      .catch(() => {})
  }, [])

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setNotice(null)
    startTransition(async () => {
      const res = await linkMarketerReferral(code)
      if (res.error) {
        setError(res.error)
        return
      }
      if (res.referral) {
        if (res.referral.created === false)
          setNotice("Hesabınız zaten bir pazarlamacıya bağlı; ilk bağlantı geçerli kalır.")
        setReferral(res.referral)
        setCode("")
      }
    })
  }

  return (
    <section
      data-testid="marketer-referral-card"
      className="rounded-2xl border border-ui-border-base bg-white p-5 shadow-sm"
    >
      <h3 className="font-bold text-ui-fg-base text-sm sm:text-base">Kurumsal referans kodu</h3>
      {referral ? (
        <div className="mt-2 space-y-1 text-sm text-ui-fg-subtle">
          <p>
            <strong className="text-ui-fg-base">{referral.marketer_name}</strong> pazarlamacısına bağlısınız,{" "}
            {dayLabel(referral.expires_at)} tarihine kadar.
          </p>
          <p className="text-xs text-ui-fg-muted">
            Kod: <span className="font-mono">{referral.ref_code}</span>
          </p>
          {notice && <p className="text-xs text-amber-700">{notice}</p>}
        </div>
      ) : (
        <form onSubmit={submit} className="mt-2 space-y-2">
          <p className="text-xs text-ui-fg-muted">
            Sizi bir depremtek.com pazarlamacısı yönlendirdiyse kodunu girin. Ödediğiniz fiyat değişmez.
          </p>
          <div className="flex gap-2">
            <input
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="Örn: AHMET-34"
              aria-label="Pazarlamacı kodu"
              maxLength={20}
              autoCapitalize="characters"
              className="min-w-0 flex-1 rounded-lg border border-ui-border-base px-3 py-2 font-mono text-sm uppercase"
            />
            <button
              type="submit"
              disabled={pending || code.trim().length < 3}
              className="shrink-0 rounded-lg bg-brand-600 px-4 py-2 text-sm font-bold text-white hover:bg-brand-700 disabled:opacity-60"
            >
              {pending ? "Kaydediliyor…" : "Kaydet"}
            </button>
          </div>
          {error && (
            <p role="alert" className="text-xs text-red-600">
              {error}
            </p>
          )}
        </form>
      )}
    </section>
  )
}
