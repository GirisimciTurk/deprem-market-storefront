"use client"

import { useState } from "react"
import { Heading } from "@modules/common/components/ui"
import AgreementBody, { printAgreement } from "@modules/common/components/agreement-body"
import { formatAcceptedAt, type Agreement } from "@lib/util/agreements"

/**
 * Siparişin "Sözleşmeler" bölümü: ödeme öncesi onaylanıp saklanan Ön
 * Bilgilendirme Formu ve Mesafeli Satış Sözleşmesi (alışverişçinin kopyası).
 * Her biri açılıp okunur ve yazdırılır. Liste boşsa hiçbir şey gösterilmez.
 */
export default function OrderAgreements({ agreements }: { agreements?: Agreement[] | null }) {
  const [openKind, setOpenKind] = useState<string | null>(null)
  if (!agreements || agreements.length === 0) return null

  const ordered = [...agreements].sort((a, b) =>
    a.kind === "pre_information" ? -1 : b.kind === "pre_information" ? 1 : 0
  )

  return (
    <div className="flex flex-col gap-3" data-testid="order-agreements">
      <Heading level="h2" className="flex flex-row text-3xl-regular my-2">
        Sözleşmeler
      </Heading>
      <ul className="flex flex-col gap-3">
        {ordered.map((doc) => {
          const open = openKind === doc.kind
          const at = formatAcceptedAt(doc.accepted_at)
          const panelId = `order-agreement-${doc.kind}`

          return (
            <li
              key={doc.kind}
              className="rounded-lg border border-ui-border-base bg-ui-bg-subtle"
              data-testid={`order-agreement-${doc.kind}`}
            >
              <div className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-small-regular font-semibold text-ui-fg-base">{doc.title}</p>
                  {at && (
                    <p className="text-small-regular text-ui-fg-subtle">Onaylandı: {at} (Türkiye saati)</p>
                  )}
                </div>
                <div className="flex gap-4 text-small-regular">
                  <button
                    type="button"
                    aria-expanded={open}
                    aria-controls={panelId}
                    onClick={() => setOpenKind(open ? null : doc.kind)}
                    className="font-semibold text-brand-600 hover:underline"
                  >
                    {open ? "Gizle" : "Oku"}
                  </button>
                  <button
                    type="button"
                    onClick={() => printAgreement(doc)}
                    className="font-semibold text-brand-600 hover:underline"
                  >
                    Yazdır
                  </button>
                </div>
              </div>
              {open && (
                <div id={panelId} className="px-4 pb-4">
                  <AgreementBody body={doc.body} />
                </div>
              )}
            </li>
          )
        })}
      </ul>
    </div>
  )
}
