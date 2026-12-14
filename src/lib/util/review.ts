// Ürün yorumu: dtm'nin yorum kaydı (/store/v1/dtm/products/{id}/reviews ve
// /store/v1/dtm/product-reviews/mine) → vitrinin StoreReview'ı. Saf eşleme.

export type StoreReviewStatus = "pending" | "approved" | "rejected"

/** Yorumun bir fotoğrafı: yazar kimliğiyle tek tek silebilir. */
export type ReviewPhoto = { id: string; url: string }

export type StoreReview = {
  id: string
  product_id: string
  product_handle: string
  product_title: string
  customer_name: string
  rating: number
  comment: string
  status?: StoreReviewStatus
  images: string[] | null
  /** Yayındaki fotoğraflar, kimlikleriyle (images ile aynı sıra). */
  photos: ReviewPhoto[]
  /** Operatör onayı bekleyen fotoğraflar; yalnız yazarın kendi listesinde dolu. */
  pending_photos: ReviewPhoto[]
  // "Satın Almış Müşteri" rozeti: gobit siparişten doğrular (yalnız giriş yapmış olmak değil).
  verified_purchase?: boolean
  created_at: string
}

export type DtmProductReview = {
  id: string
  product_id: string
  product_handle?: string
  product_title?: string
  rating: number
  title?: string
  body: string
  author_name: string
  /** gobit'in durumu; yalnız yazarın kendi listesinde gelir. */
  status?: string
  verified_purchase: boolean
  images?: string[] | null
  photos?: ReviewPhoto[] | null
  /** Yazarın kendi listesi: operatör onayı bekleyen fotoğraflar. */
  pending_photos?: ReviewPhoto[] | null
  created_at: string
}

/** gobit'in submitted|approved|rejected durumu; durum yoksa (herkese açık liste) onaylıdır. */
export function reviewStatus(status: string | undefined): StoreReviewStatus {
  if (status === undefined || status === "" || status === "approved") return "approved"
  if (status === "rejected") return "rejected"

  return "pending"
}

export function toStoreReview(r: DtmProductReview, productHandle = ""): StoreReview {
  const title = (r.title ?? "").trim()
  const images = (r.images ?? []).filter(Boolean)

  return {
    id: r.id,
    product_id: r.product_id,
    product_handle: r.product_handle || productHandle,
    product_title: r.product_title || "",
    customer_name: r.author_name,
    rating: r.rating,
    comment: title ? `${title}\n\n${r.body}` : r.body,
    status: reviewStatus(r.status),
    images: images.length ? images : null,
    photos: (r.photos ?? []).filter((p) => p?.id && p.url),
    pending_photos: (r.pending_photos ?? []).filter((p) => p?.id && p.url),
    verified_purchase: r.verified_purchase,
    created_at: r.created_at,
  }
}

/** Bir yoruma eklenebilecek en çok fotoğraf (dtm 7.'yi 409 ile reddeder). */
export const MAX_REVIEW_PHOTOS = 6

// Kimler yorum yazabilir (2026-12-14, "yorum sadece alanlar"): yalnız ürünü
// satın alıp teslim almış, giriş yapmış müşteri; ürün başına bir yorum. dtm
// formu göstermeden önce sorulur (/store/v1/dtm/products/{id}/reviews/eligibility).

/** Formun durumu: misafir, uygun ya da neden uygun olmadığı. */
export type ReviewEligibilityStatus =
  | "guest"
  | "eligible"
  | "not_purchased"
  | "not_delivered"
  | "already_reviewed"
  | "unknown"

/** dtm'nin uygunluk cevabı. */
export type DtmReviewEligibility = { eligible: boolean; reason?: string }

export const REVIEW_NOT_ELIGIBLE_MESSAGE =
  "Yalnızca bu ürünü satın alıp teslim almış müşteriler değerlendirme yazabilir."

/** dtm'nin cevabını formun durumuna çevirir; tanınmayan bir neden "uygun değil" sayılır. */
export function reviewEligibilityStatus(r: DtmReviewEligibility | null | undefined): ReviewEligibilityStatus {
  if (!r) return "unknown"
  if (r.eligible) return "eligible"
  if (r.reason === "not_delivered" || r.reason === "already_reviewed") return r.reason

  return "not_purchased"
}

/** Uygun olmayan müşteriye formun yerinde gösterilen açıklama. */
export function reviewEligibilityMessage(status: ReviewEligibilityStatus): string {
  switch (status) {
    case "guest":
      return "Değerlendirme yazmak için giriş yapın. Yalnızca bu ürünü satın alıp teslim almış müşteriler değerlendirme yazabilir."
    case "not_delivered":
      return "Siparişiniz teslim edildikten sonra bu ürünü değerlendirebilirsiniz."
    case "already_reviewed":
      return "Bu ürünü zaten değerlendirdiniz. Yorumlarınızı Hesabım › Yorumlarım sayfasından görebilirsiniz."
    case "unknown":
      return "Değerlendirme durumunuz şu an okunamadı. Lütfen daha sonra tekrar deneyin."
    case "eligible":
      return ""
    default:
      return REVIEW_NOT_ELIGIBLE_MESSAGE
  }
}

// Uzman değerlendirmesi: yalnız uzmandan platform üzerinden hizmet almış
// müşteri yazar; yorum, müşterinin uzmanla bir işine bağlanır — uzmanın
// tamamladığı bir hizmet işi ("Doğrulanmış iş") ya da uzmanın yanıtladığı bir
// talep (/store/v1/dtm/experts/{slug}/reviews/eligibility).

/** Değerlendirmenin bağlanabileceği iş: hizmet işi (job) ya da yanıtlanmış talep (request). */
export type ExpertReviewJob = { id: string; kind: "job" | "request"; title: string; at: string }

export type ExpertReviewEligibility = { eligible: boolean; reviewed: boolean; jobs: ExpertReviewJob[] }

export const EXPERT_REVIEW_NOT_ELIGIBLE_MESSAGE =
  "Yalnızca bu uzmandan platform üzerinden hizmet almış müşteriler değerlendirme yazabilir."

/** Seçim listesinde bir iş: başlığı, türü ve kısa numarası. */
export function expertReviewJobLabel(j: ExpertReviewJob): string {
  const kind = j.kind === "job" ? "Tamamlanan iş" : "Yanıtlanan talep"
  const date = j.at ? new Date(j.at).toLocaleDateString("tr-TR", { day: "numeric", month: "long", year: "numeric" }) : ""

  return [j.title, kind, date].filter(Boolean).join(" · ") + ` · #${j.id.slice(-6).toUpperCase()}`
}
