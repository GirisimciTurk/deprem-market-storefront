import { Metadata } from "next"
import { getTranslations } from "next-intl/server"
import LegalDocument from "@modules/hukuk/legal-document"

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("metadata")
  return { title: t("distanceSalesTitle"), description: t("distanceSalesDescription") }
}

/** Metin content/hukuk/mesafeli-satis-sozlesmesi.md'den gelir. */
export default function Page() {
  return <LegalDocument slug="mesafeli-satis-sozlesmesi" />
}
