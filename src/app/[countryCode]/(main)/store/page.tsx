import { Metadata } from "next"
import { getTranslations } from "next-intl/server"

import { SortOptions } from "@modules/store/components/refinement-list/sort-products"
import StoreTemplate from "@modules/store/templates"
import { listCategories } from "@lib/data/categories"
import { categoryMetaDescription, seoAlternates } from "@lib/util/seo"

export async function generateMetadata(props: {
  searchParams: Promise<{ categoryId?: string }>
}): Promise<Metadata> {
  const t = await getTranslations("metadata")
  const { categoryId } = await props.searchParams
  // Footer ve /kategoriler kategorileri /store?categoryId=… ile açar: o
  // görünümde başlık ve açıklama kategoriye ait olsun; canonical kategorinin
  // kendi sayfası (sitemap'teki /categories/<handle>).
  if (categoryId) {
    const category = (await listCategories().catch(() => [])).find((c) => c.id === categoryId)
    if (category) {
      return {
        title: t("categoryTitle", { name: category.name }),
        description: categoryMetaDescription(category),
        alternates: seoAlternates(`/categories/${category.handle}`),
      }
    }
  }
  return {
    title: t("storeTitle"),
    description: t("storeDescription"),
    alternates: seoAlternates("/store"),
  }
}

type Params = {
  searchParams: Promise<{
    sortBy?: SortOptions
    page?: string
    minPrice?: string
    maxPrice?: string
    categoryId?: string
    inStock?: string
    showcase?: string
  }>
  params: Promise<{
    countryCode: string
  }>
}

export default async function StorePage(props: Params) {
  const params = await props.params;
  const searchParams = await props.searchParams;
  const { sortBy, page, minPrice, maxPrice, categoryId, inStock, showcase } = searchParams

  return (
    <StoreTemplate
      sortBy={sortBy}
      page={page}
      minPrice={minPrice}
      maxPrice={maxPrice}
      categoryId={categoryId}
      inStock={inStock}
      showcase={showcase}
      countryCode={params.countryCode}
    />
  )
}
