import { getLocale } from "next-intl/server"
import { notFound } from "next/navigation"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import { hukukBelgesi } from "@lib/hukuk"

/**
 * Hukuki metni content/hukuk'taki tek kaynaktan basar. İngilizce arayüzde
 * bağlayıcı metnin Türkçe olduğu notuyla aynı Türkçe metin gösterilir.
 */
export default async function LegalDocument({ slug }: { slug: string }) {
  const doc = hukukBelgesi(slug)
  if (!doc) notFound()
  const isTr = (await getLocale()) === "tr"
  const [y, m, d] = doc.surum.split("-")

  return (
    <div className="content-container max-w-4xl py-16 px-4 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-extrabold text-ui-fg-base tracking-tight mb-2">{doc.baslik}</h1>
      <p className="text-ui-fg-muted mb-8 text-sm">
        {isTr ? "Son güncelleme" : "Last updated"}: {d}.{m}.{y}
      </p>
      {!isTr && (
        <p className="mb-8 rounded-lg border border-ui-border-base bg-ui-bg-subtle p-4 text-sm text-ui-fg-subtle">
          This document is published in Turkish, which is the binding version. For questions, contact
          bilgi@depremtek.com.
        </p>
      )}
      <article
        lang="tr"
        className="text-ui-fg-subtle text-sm sm:text-base leading-relaxed space-y-4
          [&_h1]:text-2xl [&_h1]:font-bold [&_h1]:text-ui-fg-base
          [&_h2]:text-xl [&_h2]:font-bold [&_h2]:text-ui-fg-base [&_h2]:mt-8 [&_h2]:mb-3 [&_h2]:border-b [&_h2]:pb-2
          [&_h3]:font-semibold [&_h3]:text-ui-fg-base [&_strong]:text-ui-fg-base
          [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:space-y-2 [&_ol]:list-decimal [&_ol]:pl-5
          [&_blockquote]:border-l-4 [&_blockquote]:border-brand-500 [&_blockquote]:bg-ui-bg-subtle [&_blockquote]:p-4
          [&_table]:w-full [&_table]:text-sm [&_table]:border-collapse [&_th]:border [&_td]:border
          [&_th]:border-ui-border-base [&_td]:border-ui-border-base [&_th]:p-2 [&_td]:p-2 [&_th]:bg-ui-bg-subtle [&_th]:text-left
          [&_code]:text-xs [&_a]:text-brand-600 [&_a]:underline"
        dangerouslySetInnerHTML={{ __html: doc.html }}
      />
      <div className="pt-10 flex flex-wrap gap-6 text-sm">
        <LocalizedClientLink href="/sozlesmeler" className="text-brand-600 hover:underline font-semibold">
          {isTr ? "Tüm sözleşme ve politikalar" : "All agreements and policies"}
        </LocalizedClientLink>
        <LocalizedClientLink href="/" className="text-brand-600 hover:underline font-semibold">
          &larr; {isTr ? "Ana Sayfa" : "Home Page"}
        </LocalizedClientLink>
      </div>
    </div>
  )
}
