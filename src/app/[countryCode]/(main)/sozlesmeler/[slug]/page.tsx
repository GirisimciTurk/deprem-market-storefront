import { Metadata } from "next"
import LegalDocument from "@modules/hukuk/legal-document"
import { notFound } from "next/navigation"
import { hukukBelgesi } from "@lib/hukuk"

type Props = { params: Promise<{ slug: string }> }

// No generateStaticParams: the layout reads cookies/headers, so a statically
// generated route fails at request time with DYNAMIC_SERVER_USAGE.
export const dynamic = "force-dynamic"

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const doc = hukukBelgesi(slug)
  return doc ? { title: `${doc.baslik} | depremtek.com` } : {}
}

export default async function Page({ params }: Props) {
  const { slug } = await params
  if (!hukukBelgesi(slug)) notFound()
  return <LegalDocument slug={slug} />
}
