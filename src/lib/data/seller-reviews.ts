"use server"

import { GobitError, gobitData, gobitFetch } from "@lib/gobit/client"
import { getAuthHeaders } from "./cookies"

export type StoreSellerReview = {
  id: string
  rating: number
  comment: string
  customer_name: string
  created_at: string
}

export type StoreSellerReviewsResponse = {
  reviews: StoreSellerReview[]
  rating_avg: number
  rating_count: number
}

// dtm'nin mağaza yorumları (/store/v1/dtm/sellers/{handle}/reviews). Bir yorum
// siparişe bağlıdır: siparişin numarası ve e-postasıyla yazılır.

/** Public — approved reviews for a seller (for the seller store page). */
export async function getSellerReviews(sellerHandle: string): Promise<StoreSellerReviewsResponse> {
  const h = encodeURIComponent(sellerHandle)
  try {
    const [reviews, entry] = await Promise.all([
      gobitData<{ id: string; author_name: string; rating: number; body: string; created_at: string }[]>(
        `/store/v1/dtm/sellers/${h}/reviews`,
        { cache: "no-store" }
      ),
      gobitData<{ rating_avg: number | null; review_count: number }>(`/store/v1/dtm/sellers/${h}`, { cache: "no-store" }),
    ])

    return {
      reviews: reviews.map((r) => ({
        id: r.id,
        rating: r.rating,
        comment: r.body,
        customer_name: r.author_name,
        created_at: r.created_at,
      })),
      rating_avg: entry.rating_avg ?? 0,
      rating_count: entry.review_count,
    }
  } catch {
    return { reviews: [], rating_avg: 0, rating_count: 0 }
  }
}

/** Mağaza yorumu: siparişin numarası ve e-postasıyla (dtm yorumu siparişe bağlar). */
export async function submitSellerReview(input: {
  seller_handle: string
  rating: number
  comment: string
  name: string
  order_id?: string
  email?: string
}): Promise<{ success: boolean; error: string | null }> {
  if (!input.order_id || !input.email) {
    return { success: false, error: "Mağaza değerlendirmesi, o mağazadan verdiğiniz siparişin sayfasından yapılır." }
  }
  try {
    await gobitFetch(`/store/v1/dtm/sellers/${encodeURIComponent(input.seller_handle)}/reviews`, {
      method: "POST",
      headers: await getAuthHeaders(),
      body: {
        order_id: input.order_id,
        author_email: input.email,
        author_name: input.name,
        rating: input.rating,
        body: input.comment,
      },
    })
    return { success: true, error: null }
  } catch (e) {
    return { success: false, error: sellerReviewError(e) }
  }
}

// dtm'nin cevabını müşteriye Türkçe anlatır. Mağazayı yalnız o mağazadan
// satın alıp teslim almış müşteri, sipariş başına bir kez değerlendirir.
function sellerReviewError(e: unknown): string {
  if (!(e instanceof GobitError)) return "Değerlendirmeniz gönderilemedi. Lütfen daha sonra tekrar deneyin."
  if (e.status === 403 && e.code === "depremtek_review_not_eligible")
    return "Yalnızca bu mağazadan satın alıp teslim almış müşteriler değerlendirme yazabilir."
  if (e.status === 403) return "Bu sipariş bu e-posta adresine ait değil."
  if (e.status === 409 && /zaten/.test(e.message)) return "Bu sipariş için mağazayı zaten değerlendirdiniz."
  if (e.status === 409) return "Bu sipariş bu mağazadan ürün içermiyor."
  if (e.status === 404) return "Sipariş ya da mağaza bulunamadı."
  if (e.status === 422) return "Lütfen puanı, adınızı ve yorumunuzu kontrol edin."
  if (e.status === 429) return "Çok fazla deneme yapıldı. Lütfen biraz sonra tekrar deneyin."
  return "Değerlendirmeniz gönderilemedi. Lütfen daha sonra tekrar deneyin."
}
