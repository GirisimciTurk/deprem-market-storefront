import { Metadata } from "next"
import { getTranslations } from "next-intl/server"
import LegalDocument from "@modules/hukuk/legal-document"

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("metadata")
  return { title: t("cookiePolicyTitle"), description: t("cookiePolicyDescription") }
}

/** Metin content/hukuk/cerez-politikasi.md'den gelir. */
export default function Page() {
  return <LegalDocument slug="cerez-politikasi" />
}
