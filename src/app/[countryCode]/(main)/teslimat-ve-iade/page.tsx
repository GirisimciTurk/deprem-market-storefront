import { Metadata } from "next"
import { getTranslations } from "next-intl/server"
import LegalDocument from "@modules/hukuk/legal-document"

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("metadata")
  return { title: t("deliveryReturnsTitle"), description: t("deliveryReturnsDescription") }
}

/** Metin content/hukuk/teslimat-iptal-ve-iade.md'den gelir. */
export default function Page() {
  return <LegalDocument slug="teslimat-iptal-ve-iade" />
}
