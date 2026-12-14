import { StoreProduct } from "types/store"
import { SITE_CONTACT } from "@lib/config/contact"
import { getDecimalDigits } from "@lib/util/money"
import { productBrandName } from "@lib/util/seo"

type ProductJsonLdProps = {
  product: StoreProduct
  url: string
  /** Onaylı yorumlardan hesaplanan ortalama/sayı. reviewCount>0 ise schema'ya eklenir. */
  aggregateRating?: { ratingValue: number; reviewCount: number }
}

export default function ProductJsonLd({ product, url, aggregateRating }: ProductJsonLdProps) {
  const cheapestVariant = product.variants?.reduce(
    (min, v) => {
      const price = v.calculated_price?.calculated_amount
      if (price && (!min || price < min)) return price
      return min
    },
    null as number | null
  )

  const currency =
    product.variants?.[0]?.calculated_price?.currency_code?.toUpperCase() || "TRY"
  // calculated_amount en küçük birimle (kuruş); schema.org fiyatı ana birimle
  // ister ("2790.00"). Kuruş olduğu gibi yazılınca Google fiyatı 100 katı görüyordu.
  const digits = getDecimalDigits(currency)

  const brand = productBrandName(product)

  const hasStock = product.variants?.some(
    (v) => (v.inventory_quantity ?? 0) > 0 || v.manage_inventory === false
  )

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.title,
    description: product.description || product.subtitle || product.title,
    image: product.thumbnail
      ? [product.thumbnail]
      : product.images?.map((img) => img.url) || [],
    url,
    sku: product.variants?.[0]?.sku || product.id,
    // Gerçek marka (ürünün subtitle'ı) yoksa brand hiç yazılmaz; mağaza adı
    // marka değildir.
    ...(brand ? { brand: { "@type": "Brand", name: brand } } : {}),
    ...(aggregateRating && aggregateRating.reviewCount > 0
      ? {
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: aggregateRating.ratingValue,
            reviewCount: aggregateRating.reviewCount,
            bestRating: 5,
            worstRating: 1,
          },
        }
      : {}),
    ...(cheapestVariant
      ? {
          offers: {
            "@type": "Offer",
            url,
            priceCurrency: currency,
            price: (cheapestVariant / Math.pow(10, digits)).toFixed(digits),
            availability: hasStock
              ? "https://schema.org/InStock"
              : "https://schema.org/OutOfStock",
            // Pazaryeri: satıcı ürünü sunan mağazadır, platform değil.
            ...(product.seller?.name
              ? { seller: { "@type": "Organization", name: product.seller.name } }
              : {}),
          },
        }
      : {}),
  }

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
    />
  )
}

export function OrganizationJsonLd({ baseUrl }: { baseUrl: string }) {
  const site = baseUrl.replace(/\/$/, "")
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "depremtek.com",
    legalName: "DEV YAPIMCILIK YAYINCILIK SAN. TİC. LTD. ŞTİ.",
    url: site,
    logo: `${site}/icon`,
    description:
      "depremtek.com, afet ve acil durum hazırlık ürünlerini sunan mağazaları buluşturan bir pazaryeridir: deprem çantaları, ilk yardım setleri ve acil durum ekipmanları.",
    email: "bilgi@depremtek.com",
    address: {
      "@type": "PostalAddress",
      streetAddress: "Halkalı Merkez Mah. Fatih Cad. No:112/2",
      addressLocality: "Küçükçekmece",
      addressRegion: "İstanbul",
      addressCountry: "TR",
    },
    contactPoint: {
      "@type": "ContactPoint",
      telephone: SITE_CONTACT.schemaTelephone,
      contactType: "customer service",
      availableLanguage: ["Turkish", "English"],
    },
    sameAs: [
      "https://girisimciturk.com/ekyp/deprem-teknolojileri/",
    ],
  }

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
    />
  )
}

export function BreadcrumbJsonLd({
  items,
}: {
  items: { name: string; url: string }[]
}) {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: item.url,
    })),
  }

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
    />
  )
}
