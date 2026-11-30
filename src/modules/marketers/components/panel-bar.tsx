"use client"

import { useTransition } from "react"
import { useParams } from "next/navigation"
import { marketerSignOut } from "@lib/data/marketer"

/** Panelin üst şeridi: hesap ve çıkış. Davet bağlantıları InviteLinks'te. */
export default function MarketerPanelBar({ email }: { email: string }) {
  const { countryCode } = useParams() as { countryCode: string }
  const [isPending, startTransition] = useTransition()

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-ui-border-base bg-ui-bg-subtle px-4 py-3">
      <p className="min-w-0 truncate text-sm text-ui-fg-subtle">
        Pazarlamacı hesabı: <strong className="text-ui-fg-base">{email}</strong>
      </p>
      <button
        type="button"
        disabled={isPending}
        onClick={() => startTransition(() => marketerSignOut(countryCode))}
        className="text-xs font-semibold text-brand-600 hover:underline disabled:opacity-60"
      >
        Çıkış Yap
      </button>
    </div>
  )
}
