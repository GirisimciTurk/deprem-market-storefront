import { Metadata } from "next"
import { getTranslations } from "next-intl/server"
import LegalDocument from "@modules/hukuk/legal-document"

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("metadata")
  return { title: t("preInfoTitle"), description: t("preInfoDescription") }
}

/** Metin content/hukuk/on-bilgilendirme-formu.md'den gelir. */
export default function Page() {
  return <LegalDocument slug="on-bilgilendirme-formu" />
}
