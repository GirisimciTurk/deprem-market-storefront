"use client"

import { clx } from "@modules/common/components/ui"
import { formatAcceptedAt, type Agreement } from "@lib/util/agreements"

/**
 * Mesafeli satış belgesinin metni (dtm'nin html/template ile çizdiği güvenilir
 * HTML). Kaydırılabilir bir kutuda, sayfa düzenini bozmadan gösterilir: uzun
 * satırlar kırılır, tablo kutunun içinde yatay kayar.
 */
export default function AgreementBody({
  body,
  className,
  "data-testid": dataTestId,
}: {
  body: string
  className?: string
  "data-testid"?: string
}) {
  return (
    <div
      className={clx(
        "max-h-80 overflow-auto break-words rounded-md border border-ui-border-base bg-white p-4 text-sm leading-relaxed text-ui-fg-base",
        "[&_h2]:mb-2 [&_h2]:text-base [&_h2]:font-bold [&_h3]:mb-1 [&_h3]:mt-4 [&_h3]:text-sm [&_h3]:font-semibold",
        "[&_p]:mb-2 [&_table]:my-2 [&_table]:w-full [&_table]:text-xs [&_td]:border [&_td]:border-ui-border-base [&_td]:p-1",
        "[&_th]:border [&_th]:border-ui-border-base [&_th]:p-1 [&_th]:font-semibold",
        className
      )}
      data-testid={dataTestId}
      // Arka uç html/template ile kaçışlı çizer; metin güvenilirdir.
      dangerouslySetInnerHTML={{ __html: body }}
    />
  )
}

const escapeHtml = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] as string)

/**
 * Belgeyi yazdırılabilir, sade bir pencerede açıp yazdırma iletişimini başlatır.
 * Açılır pencere engellenirse sayfanın kendisi yazdırılır.
 */
export function printAgreement(doc: Pick<Agreement, "title" | "body" | "accepted_at" | "version">) {
  const w = window.open("", "_blank")
  if (!w) {
    window.print()
    return
  }
  const accepted = formatAcceptedAt(doc.accepted_at)
  w.document.write(`<!doctype html>
<html lang="tr"><head><meta charset="utf-8"><title>${escapeHtml(doc.title)}</title>
<style>
body{font-family:system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif;font-size:12pt;line-height:1.5;color:#111;margin:24px;}
h2{font-size:16pt;margin:0 0 8px}h3{font-size:12pt;margin:16px 0 4px}
table{border-collapse:collapse;width:100%;font-size:10pt}th,td{border:1px solid #999;padding:4px}
.meta{color:#555;font-size:10pt;border-top:1px solid #ccc;margin-top:16px;padding-top:8px}
</style></head><body>
${doc.body}
<p class="meta">${accepted ? `Onay zamanı: ${escapeHtml(accepted)} (Türkiye saati) · ` : ""}Belge sürümü: ${escapeHtml(doc.version || "")}</p>
</body></html>`)
  w.document.close()
  w.focus()
  w.print()
}
