/**
 * SEO'da "birincil" olarak kabul edilen bölge öneki.
 *
 * URL'deki önek DİL değil BÖLGE'dir (bölgenin ülke kodu). Dil seçimi
 * cookie tabanlı, yani /tr, /de, /fr … hepsi AYNI Türkçe içeriği sunar; yalnız
 * fiyat/bölge bağlamı değişir. Bu yüzden arama motorlarına tek bir sürüm
 * gösterilir: canonical ve sitemap birincil bölgeye sabitlenir.
 *
 * Aksi halde her sayfa ülke sayısı kadar (canlıda 8) kopya olarak indekslenir;
 * her kopya kendini canonical gösterdiği için Google bunları ayrı özgün sayfa
 * sanar → sıralama sinyalleri bölünür, tarama bütçesi boşa gider.
 */
export const PRIMARY_REGION = (
  process.env.NEXT_PUBLIC_DEFAULT_REGION || "tr"
).toLowerCase()

/**
 * Bölge önekinden bağımsız canonical yol üretir.
 * `canonicalPath("/products/kask")` → `/tr/products/kask`, `canonicalPath("/")` → `/tr`
 *
 * Yol başında "/" beklenir; metadataBase'e göre çözülür.
 */
export function canonicalPath(pathWithoutRegion: string): string {
  const clean = pathWithoutRegion.startsWith("/")
    ? pathWithoutRegion
    : `/${pathWithoutRegion}`
  // Ana sayfa: "/tr/" değil "/tr" (Next sondaki eğik çizgiyi yönlendirir).
  if (clean === "/") return `/${PRIMARY_REGION}`
  return `/${PRIMARY_REGION}${clean}`
}

/**
 * Metadata `alternates` bloğu: canonical + hreflang birlikte üretilir ki ikisi
 * birbiriyle çelişmesin (önceki halinde canonical kendini, hreflang ise /tr'yi
 * gösteriyordu — birbirini yalanlayan iki sinyal).
 */
export function seoAlternates(pathWithoutRegion: string) {
  const primary = canonicalPath(pathWithoutRegion)
  return {
    canonical: primary,
    languages: {
      tr: primary,
      "x-default": primary,
    },
  }
}

/** Google'ın arama sonucunda genelde kesmeden gösterdiği uzunluk. */
export const META_DESCRIPTION_MAX = 155

/**
 * Serbest metni (HTML ya da Markdown olabilir) tek satırlık düz metne çevirir:
 * etiketler, Markdown işaretleri ve fazla boşluklar atılır.
 */
export function toPlainText(input: string | null | undefined): string {
  if (!input) return ""
  return input
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[#*_`>~|]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
}

/**
 * Meta açıklaması: metni düz metne çevirir, `max` karakteri aşarsa sözcük
 * sınırında kesip "…" ekler. Metin boşsa `fallback` kullanılır (o da kesilir).
 */
export function buildMetaDescription(
  text: string | null | undefined,
  fallback = "",
  max = META_DESCRIPTION_MAX
): string {
  const plain = toPlainText(text) || toPlainText(fallback)
  if (plain.length <= max) return plain
  const cut = plain.slice(0, max - 1)
  const lastSpace = cut.lastIndexOf(" ")
  const base = lastSpace > max * 0.6 ? cut.slice(0, lastSpace) : cut

  return `${base.replace(/[\s,;:.\-–—]+$/, "")}…`
}

type SeoProduct = {
  title?: string | null
  subtitle?: string | null
  description?: string | null
  categories?: { name?: string | null }[] | null
}

/** Ürün meta açıklaması: ürün açıklamasından; yoksa "Ürün adı – Kategori". */
export function productMetaDescription(product: SeoProduct, siteName = "depremTek Market"): string {
  const title = (product.title || "").trim()
  const category = product.categories?.find((c) => c?.name?.trim())?.name?.trim()
  const fallback = category
    ? `${title} – ${category} kategorisinde, ${siteName}'te.`
    : `${title} – ${siteName}.`

  return buildMetaDescription(product.description, fallback)
}

/**
 * Ürünün markası. gobit'te markanın adı ürünün alt başlığına (subtitle)
 * yazılır (vitrinin "Marka" satırı da buradan okur). Marka yoksa undefined:
 * JSON-LD'ye mağaza adını marka diye yazmak yanıltıcı olur.
 */
export function productBrandName(product: Pick<SeoProduct, "subtitle">): string | undefined {
  const name = product.subtitle?.trim()

  return name ? name : undefined
}

/** Kategori meta açıklaması: kategorinin açıklamasından; yoksa ada dayalı genel cümle. */
export function categoryMetaDescription(category: { name?: string | null; description?: string | null }): string {
  const name = (category.name || "").trim()
  const fallback = name
    ? `${name} kategorisindeki deprem ve afet hazırlık ürünlerini, satıcıları ve fiyatlarıyla depremTek Market'te inceleyin.`
    : ""

  return buildMetaDescription(category.description, fallback)
}
