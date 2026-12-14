import { Metadata } from "next"
import LegalDocument from "@modules/hukuk/legal-document"
import { hukukBelgesi, tumHukukSluglari } from "@lib/hukuk"

type Props = { params: Promise<{ slug: string }> }

export function generateStaticParams() {
  return tumHukukSluglari().map((slug) => ({ slug }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const doc = hukukBelgesi(slug)
  return doc ? { title: `${doc.baslik} | depremtek.com` } : {}
}

export default async function Page({ params }: Props) {
  const { slug } = await params
  return <LegalDocument slug={slug} />
}
