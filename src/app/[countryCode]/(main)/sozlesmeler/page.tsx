import { Metadata } from "next"
import { getLocale } from "next-intl/server"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import { HUKUK_GRUPLARI, hukukBelgesi } from "@lib/hukuk"

export const metadata: Metadata = {
  title: "Sözleşmeler ve Politikalar | depremtek.com",
  description: "depremtek.com'da geçerli tüm sözleşmeler, aydınlatma metinleri ve politikalar.",
}

export default async function SozlesmelerPage() {
  const isTr = (await getLocale()) === "tr"
  return (
    <div className="content-container max-w-4xl py-16 px-4 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-extrabold text-ui-fg-base tracking-tight mb-2">
        {isTr ? "Sözleşmeler ve Politikalar" : "Agreements and Policies"}
      </h1>
      <p className="text-ui-fg-muted mb-10 text-sm">
        {isTr
          ? "depremtek.com'da geçerli tüm metinler. Sorularınız için bilgi@depremtek.com."
          : "All documents in force on depremtek.com (in Turkish). Questions: bilgi@depremtek.com."}
      </p>
      <div className="grid gap-10 sm:grid-cols-2">
        {HUKUK_GRUPLARI.map((g) => (
          <section key={g.baslik}>
            <h2 className="text-lg font-bold text-ui-fg-base mb-3 border-b pb-2">{g.baslik}</h2>
            <ul className="space-y-2">
              {g.sluglar.map((s) => {
                const doc = hukukBelgesi(s)
                if (!doc) return null
                return (
                  <li key={s}>
                    <LocalizedClientLink href={`/sozlesmeler/${s}`} className="text-brand-600 hover:underline">
                      {doc.baslik}
                    </LocalizedClientLink>
                  </li>
                )
              })}
            </ul>
          </section>
        ))}
      </div>
    </div>
  )
}
