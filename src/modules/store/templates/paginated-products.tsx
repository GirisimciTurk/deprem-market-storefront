import { listProductsWithSort } from "@lib/data/products"
import { getRegion } from "@lib/data/regions"
import { listCategories } from "@lib/data/categories"
import { expandCategoryIds } from "@lib/util/category-tree"
import { SortOptions } from "@modules/store/components/refinement-list/sort-products"
import InfiniteProducts from "./infinite-products"

const PRODUCT_LIMIT = 12

type PaginatedProductsParams = {
  limit: number
  collection_id?: string[]
  category_id?: string[]
  id?: string[]
  order?: string
}

export default async function PaginatedProducts({
  sortBy,
  page,
  collectionId,
  categoryId,
  productsIds,
  countryCode,
  minPrice,
  maxPrice,
  inStock,
  showcase,
}: {
  sortBy?: SortOptions
  page: number
  collectionId?: string
  categoryId?: string
  productsIds?: string[]
  countryCode: string
  minPrice?: string
  maxPrice?: string
  inStock?: string
  showcase?: string
}) {
  const queryParams: PaginatedProductsParams = {
    limit: PRODUCT_LIMIT,
  }

  if (collectionId) {
    queryParams["collection_id"] = [collectionId]
  }

  // categoryId virgülle ayrılmış çoklu seçim olabilir (cat_1,cat_2).
  // Seçim ALT KATEGORİLERİYLE genişletilir: ürün sorgusu `category_id`'yi
  // doğrudan atama olarak yorumlar, ürünler de yaprak kategorilere atandığı için
  // ana kategori seçildiğinde sonuç boş gelirdi.
  const selectedCategoryIds = categoryId
    ? categoryId.split(",").filter(Boolean)
    : []
  let expandedCategoryIds: string[] = []
  if (selectedCategoryIds.length) {
    const categories = await listCategories().catch((e) => {
      // Sessiz düşerse genişletme yapılmaz ve "ana kategori boş" hatası geri
      // gelir; en azından iz bıraksın.
      console.warn(
        `[products] Kategori ağacı alınamadı, alt kategoriler filtreye dahil edilemiyor: ${e}`
      )
      return []
    })
    expandedCategoryIds = expandCategoryIds(selectedCategoryIds, categories ?? [])
    queryParams["category_id"] = expandedCategoryIds
  }

  if (productsIds) {
    queryParams["id"] = productsIds
  }

  if (sortBy === "created_at") {
    queryParams["order"] = "created_at"
  }

  const region = await getRegion(countryCode)

  if (!region) {
    return null
  }

  const {
    response: { products, count },
  } = await listProductsWithSort({
    page,
    queryParams,
    sortBy,
    countryCode,
    minPrice,
    maxPrice,
    inStock,
    showcase,
  })

  return (
    <>
      {/* Listelemelerin tek KDV notu: kartlara tek tek eklemek kalabalık yapar. */}
      {count > 0 && (
        <p className="mb-3 text-xs text-ui-fg-muted" data-testid="listing-vat-note">
          Fiyatlara KDV dahildir.
        </p>
      )}
      <InfiniteProducts
        initialProducts={products}
        region={region}
        sortBy={sortBy}
        collectionId={collectionId}
        categoryIds={expandedCategoryIds}
        productsIds={productsIds}
        countryCode={countryCode}
        minPrice={minPrice}
        maxPrice={maxPrice}
        inStock={inStock}
        showcase={showcase}
        initialCount={count}
      />
    </>
  )
}

