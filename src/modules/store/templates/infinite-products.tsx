"use client"

import React, { useState, useEffect, useRef } from "react"
import { StoreProduct, StoreProductListParams, StoreRegion } from "types/store"
import ProductPreview from "@modules/products/components/product-preview"
import { listProductsWithSort } from "@lib/data/products"
import { SortOptions } from "@modules/store/components/refinement-list/sort-products"

type InfiniteProductsProps = {
  initialProducts: StoreProduct[]
  region: StoreRegion
  sortBy?: SortOptions
  collectionId?: string
  /**
   * SUNUCUDA alt kategorileriyle genişletilmiş id listesi. Ham `categoryId`
   * string'i alınsaydı "daha fazla yükle" ilk sayfadan FARKLI bir küme
   * sorgulardı (ana kategoride ilk 12 ürün gelir, devamı boş dönerdi).
   */
  categoryIds?: string[]
  productsIds?: string[]
  countryCode: string
  minPrice?: string
  maxPrice?: string
  inStock?: string
  showcase?: string
  initialCount: number
}

export default function InfiniteProducts({
  initialProducts,
  region,
  sortBy,
  collectionId,
  categoryIds,
  productsIds,
  countryCode,
  minPrice,
  maxPrice,
  inStock,
  showcase,
  initialCount,
}: InfiniteProductsProps) {
  const [products, setProducts] = useState<StoreProduct[]>(initialProducts)
  const [page, setPage] = useState(1)
  const [hasMore, setHasMore] = useState(initialProducts.length < initialCount)
  const [isLoading, setIsLoading] = useState(false)
  const categoryKey = categoryIds?.join(",") ?? ""
  const loaderRef = useRef<HTMLDivElement>(null)

  // Filtre/sıralama değişince yerel durumu sıfırla.
  //
  // Bağımlılık dizinin KİMLİĞİ değil İÇERİĞİ: sunucu her yeniden render'da
  // (ör. sepete ekle → revalidateTag) yeni bir dizi üretiyor, kimliğe bakmak
  // kullanıcının kaydırarak yüklediği sayfaları siliyor ve liste 12 ürüne
  // geri dönüyordu.
  const initialKey = initialProducts.map((p) => p.id).join(",")
  useEffect(() => {
    setProducts(initialProducts)
    setPage(1)
    setHasMore(initialProducts.length < initialCount)
    setIsLoading(false)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialKey, initialCount])

  const loadMoreProducts = async () => {
    if (isLoading || !hasMore) return
    setIsLoading(true)

    try {
      const nextPageNum = page + 1
      const queryParams: StoreProductListParams = { limit: 12 }
      if (collectionId) queryParams["collection_id"] = [collectionId]
      if (categoryIds?.length) queryParams["category_id"] = categoryIds
      if (productsIds) queryParams["id"] = productsIds
      if (sortBy === "created_at") queryParams["order"] = "created_at"

      const {
        response: { products: newProducts },
      } = await listProductsWithSort({
        page: nextPageNum,
        queryParams,
        sortBy,
        countryCode,
        minPrice,
        maxPrice,
        inStock,
        showcase,
      })

      if (newProducts.length > 0) {
        setProducts((prev) => {
          // Filter out duplicates just in case
          const prevIds = new Set(prev.map((p) => p.id))
          const filteredNew = newProducts.filter((p) => !prevIds.has(p.id))
          return [...prev, ...filteredNew]
        })
        setPage(nextPageNum)
        if (products.length + newProducts.length >= initialCount || newProducts.length < 12) {
          setHasMore(false)
        }
      } else {
        setHasMore(false)
      }
    } catch (error) {
      console.error("Error loading more products:", error)
    } finally {
      setIsLoading(false)
    }
  }

  // Gözlemci her zaman son çizimin yükleyicisini çağırır; gözlemcinin ne zaman
  // yeniden kurulduğunu aşağıdaki bağımlılık listesi belirler.
  const loadMoreRef = useRef(loadMoreProducts)
  useEffect(() => {
    loadMoreRef.current = loadMoreProducts
  })

  useEffect(() => {
    const currentLoader = loaderRef.current
    if (!currentLoader || !hasMore) return

    const observer = new IntersectionObserver(
      (entries) => {
        const first = entries[0]
        if (first.isIntersecting && hasMore && !isLoading) {
          loadMoreRef.current()
        }
      },
      { threshold: 0.1 }
    )

    observer.observe(currentLoader)

    return () => {
      observer.unobserve(currentLoader)
    }
    // Bağımlılıkta dizinin KİMLİĞİ değil İÇERİĞİ var: sunucu her render'da yeni
    // bir dizi üretiyor, kimliğe bakmak gözlemciyi boşuna yeniden kurardı.
  }, [hasMore, isLoading, page, sortBy, collectionId, categoryKey, productsIds, minPrice, maxPrice, inStock, showcase, products.length])

  if (products.length === 0) {
    return (
      <div
        className="flex flex-col items-center justify-center text-center py-24 px-6 text-slate-500"
        data-testid="no-products-message"
      >
        <span className="text-base font-medium text-slate-700">
          Aradığınız kriterlere uygun ürün bulunamadı.
        </span>
        <span className="text-sm mt-2 text-slate-500">
          Filtreleri temizleyerek tekrar deneyebilirsiniz.
        </span>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-y-6">
      <ul
        className="grid grid-cols-2 w-full small:grid-cols-3 medium:grid-cols-4 gap-x-6 gap-y-8"
        data-testid="products-list"
      >
        {products.map((p) => (
          <li key={p.id}>
            <ProductPreview product={p} region={region} />
          </li>
        ))}
      </ul>

      {/* Loading indicator triggered by scroll */}
      {hasMore && (
        <div
          ref={loaderRef}
          className="flex justify-center items-center py-12 w-full"
        >
          <div className="flex items-center gap-x-2 text-slate-500 text-sm bg-slate-50 border border-slate-100/50 rounded-full px-4 py-2 shadow-xs">
            <span className="w-4 h-4 border-2 border-brand-500 border-t-transparent rounded-full animate-spin"></span>
            Ürünler Yükleniyor...
          </div>
        </div>
      )}

      {!hasMore && products.length > 0 && (
        <div className="text-center py-12 text-slate-400 text-sm border-t border-slate-100 mt-6">
          Tüm ürünler listelendi.
        </div>
      )}
    </div>
  )
}
