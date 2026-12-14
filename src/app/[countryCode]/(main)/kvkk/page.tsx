import { Metadata } from "next"
import { getTranslations } from "next-intl/server"
import LegalDocument from "@modules/hukuk/legal-document"

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("metadata")
  return { title: t("kvkkTitle"), description: t("kvkkDescription") }
}

/** Metin content/hukuk/kvkk-aydinlatma-metni.md'den gelir. */
export default function Page() {
  return <LegalDocument slug="kvkk-aydinlatma-metni" />
}
