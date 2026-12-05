import { Metadata } from "next"
import { Suspense, type CSSProperties } from "react"
import { getLocale, getTranslations } from "next-intl/server"

import StoreTemplate from "@modules/store/templates"
import { SortOptions } from "@modules/store/components/refinement-list/sort-products"
import FeaturedSellers from "@modules/sellers/components/featured-sellers"
import ShowcaseSections from "@modules/home/components/showcase-sections"
import HeroSlider from "@modules/home/components/hero-slider"
import { SiteLogos } from "@modules/layout/components/site-logos"
import { isShowcaseKey } from "@lib/showcase"
import { listCategories } from "@lib/data/categories"
import { listProducts } from "@lib/data/products"
import { seoAlternates } from "@lib/util/seo"

/** Grubun diğer siteleri şeridinin renkleri ve genişliği (brand paleti, content-container genişliği) */
const ekosistem = {
  "--eko-accent": "#3576BA",
  "--eko-accent-ink": "#285B92",
  "--eko-ink": "#17365A",
  "--eko-ink-2": "#4B5563",
  "--eko-ink-3": "#6B7280",
  "--eko-line": "#E5E7EB",
  "--eko-wrap": "1440px",
  "--eko-pad": "24px",
  "--eko-top": "48px",
} as CSSProperties

/** Ana sayfaya kategori seçmeden gelindiğinde seçili gelecek kategori (handle). */
const DEFAULT_CATEGORY_HANDLE = "karbon-fiber"

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("metadata")
  return {
    title: t("homeTitle"),
    description: t("homeDescription"),
    // Ana sayfa canonical'ı birincil bölgeye sabit (/tr); ?categoryId gibi
    // süzgeçli görünümler de ana sayfaya işaret eder.
    alternates: seoAlternates("/"),
  }
}

type Params = {
  params: Promise<{ countryCode: string }>
  searchParams: Promise<{
    sortBy?: SortOptions
    page?: string
    minPrice?: string
    maxPrice?: string
    categoryId?: string
    inStock?: string
    showcase?: string
  }>
}

export default async function Home(props: Params) {
  const { countryCode } = await props.params
  const { sortBy, page, minPrice, maxPrice, categoryId: rawCategoryId, inStock, showcase } =
    await props.searchParams
  const t = await getTranslations("metadata")
  const locale = await getLocale()

  // Varsayılan kategori: URL'de hiç `categoryId` yoksa "Karbon Fiber" seçili gelir.
  // `categoryId=` (boş) ise kullanıcı seçimi bilerek kaldırmıştır → tüm ürünler;
  // RefinementList ana sayfada boşaltırken paramı silmek yerine boş bırakır ki
  // varsayılan geri gelmesin. Kategori bulunamazsa (silinmiş/handle değişmiş)
  // sessizce filtresiz devam edilir.
  // Varsayılan kategori boşsa (ürünü yoksa) ana sayfa boş bir grid yerine tüm
  // ürünlerle açılır.
  const categoryId =
    rawCategoryId !== undefined
      ? rawCategoryId || undefined
      : await listCategories()
          .then((cats) => cats.find((c) => c.handle === DEFAULT_CATEGORY_HANDLE)?.id)
          .then(async (id) => {
            if (!id) return undefined
            const { response } = await listProducts({
              countryCode,
              queryParams: { category_id: [id], limit: 1 },
            })
            return response.count > 0 ? id : undefined
          })
          .catch(() => undefined)

  // Ana sayfa: ürünler EN ÜSTTE başlasın (sol filtreler + ürün gridi). İkincil
  // içerik (öne çıkan satıcılar + PDF vizyon şeridi) gridin altına alındı; geri
  // kalan gezinme sağdaki menü şeridinde (CategoryDrawer). Büyük "mağaza" başlığı
  // yalnız /store'da; ana sayfada SEO/erişilebilirlik için görsel-gizli H1.
  // Bir vitrin (hızlı filtre) seçiliyken üstteki vitrin şeritleri gizlenir; aksi
  // halde aynı başlık hem şerit hem filtrelenmiş grid olarak iki kez çıkardı.
  const showcaseActive = isShowcaseKey(showcase)

  // ShowcaseSections/FeaturedSellers kendi ürün çekimlerini yapıyor. Suspense
  // dışında kaldıklarında filtre tıklamasındaki RSC turunun commit'ini de
  // bloklyorlardı (panel saniyelerce "cevapsız" görünüyordu) → akışa alındılar.
  return (
    <>
      <h1 className="sr-only">{t("homeTitle")}</h1>
      {/* Karşılama slider'ı — gorseller/sliders görselleri (bkz. hero-slider/slides.ts). */}
      <HeroSlider />
      {!showcaseActive && (
        <Suspense fallback={null}>
          <ShowcaseSections countryCode={countryCode} />
        </Suspense>
      )}
      <StoreTemplate
        sortBy={sortBy}
        page={page}
        minPrice={minPrice}
        maxPrice={maxPrice}
        categoryId={categoryId}
        inStock={inStock}
        showcase={showcase}
        countryCode={countryCode}
        showSeoContent={false}
        keepEmptyCategoryParam
      />
      <Suspense fallback={null}>
        <FeaturedSellers />
      </Suspense>
      {/* Daha fazla hizmet, ürün ve iş fırsatları: girisimcifest.com'daki şeridin aynısı */}
      <SiteLogos
        self="depremtek"
        lang={locale === "en" ? "en" : "tr"}
        style={ekosistem}
      />
    </>
  )
}
