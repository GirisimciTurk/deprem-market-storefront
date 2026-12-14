import { Metadata } from "next"
import { getTranslations } from "next-intl/server"
import LegalDocument from "@modules/hukuk/legal-document"

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("metadata")
  return { title: t("privacyTitle"), description: t("privacyDescription") }
}

/** Metin content/hukuk/gizlilik-ve-guvenlik.md'den gelir. */
export default function Page() {
  return <LegalDocument slug="gizlilik-ve-guvenlik" />
}
