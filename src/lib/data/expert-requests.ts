"use server"

import { revalidateTag } from "next/cache"
import { GobitError, gobitData, gobitFetch } from "@lib/gobit/client"
import { getAuthHeaders } from "./cookies"
import type { ExpertReview } from "./experts"
import { EXPERT_REVIEW_NOT_ELIGIBLE_MESSAGE, type ExpertReviewEligibility } from "@lib/util/review"

/** Uzmana iletişim talebi (dtm): giriş gerekir. */
export async function sendExpertRequest(
  slug: string,
  input: { name: string; phone: string; email?: string; city?: string; topic?: string; message?: string }
): Promise<{ success: boolean; error: string | null }> {
  const headers = await getAuthHeaders()
  if (!headers.cookie) return { success: false, error: "Uzmana talep göndermek için giriş yapın." }
  try {
    await gobitFetch(`/store/v1/dtm/experts/${encodeURIComponent(slug)}/requests`, {
      method: "POST",
      headers,
      body: {
        sender_name: input.name,
        phone: input.phone,
        email: input.email ?? "",
        city: input.city ?? "",
        topic: input.topic ?? "",
        message: input.message ?? "",
      },
    })
    return { success: true, error: null }
  } catch (e) {
    return { success: false, error: e instanceof Error ? e.message : String(e) }
  }
}

/**
 * Hesap bu uzmanı değerlendirebilir mi; değerlendirmenin bağlanabileceği işler
 * (uzmanın tamamladığı hizmet işleri ve yanıtladığı talepler). Yalnız hesabın
 * kendi işleri döner. Giriş yoksa null.
 */
export async function getExpertReviewEligibility(slug: string): Promise<ExpertReviewEligibility | null> {
  const headers = await getAuthHeaders()
  if (!headers.cookie) return null
  return gobitData<ExpertReviewEligibility>(`/store/v1/dtm/experts/${encodeURIComponent(slug)}/reviews/eligibility`, {
    headers,
    cache: "no-store",
  })
    .then((r) => ({ eligible: !!r.eligible, reviewed: !!r.reviewed, jobs: r.jobs ?? [] }))
    .catch((e) => {
      if (e instanceof GobitError && e.status === 401) return null
      throw e
    })
}

/**
 * Uzmana değerlendirme (dtm): giriş gerekir; yalnız uzmandan platform
 * üzerinden hizmet almış hesap yazar ve yorum o işe bağlanır (job_id). Her
 * hesap bir uzmana bir kez yazar.
 */
export async function writeExpertReview(
  slug: string,
  input: { author_name: string; rating: number; body: string; job_id: string }
): Promise<{ success: boolean; error: string | null; unauthorized?: boolean }> {
  const headers = await getAuthHeaders()
  if (!headers.cookie) {
    return { success: false, error: "Değerlendirme yazmak için giriş yapın.", unauthorized: true }
  }
  try {
    await gobitFetch(`/store/v1/dtm/experts/${encodeURIComponent(slug)}/reviews`, {
      method: "POST",
      headers,
      body: {
        author_name: input.author_name,
        rating: input.rating,
        body: input.body,
        job_id: input.job_id,
      },
    })
    // Kart puanı ve yorum listesi "experts" etiketiyle önbellekte.
    revalidateTag("experts")
    return { success: true, error: null }
  } catch (e) {
    return { success: false, ...reviewError(e) }
  }
}

/** Hesabın bu uzmana yazdığı değerlendirme; yoksa (ya da giriş yoksa) null. */
export async function getMyExpertReview(slug: string): Promise<ExpertReview | null> {
  const headers = await getAuthHeaders()
  if (!headers.cookie) return null
  return gobitData<ExpertReview>(`/store/v1/dtm/experts/${encodeURIComponent(slug)}/reviews/mine`, {
    headers,
    cache: "no-store",
  }).catch((e) => {
    if (e instanceof GobitError && (e.status === 404 || e.status === 401)) return null
    throw e
  })
}

// gobit'in İngilizce hata metinlerini ziyaretçiye Türkçe anlatır.
function reviewError(e: unknown): { error: string; unauthorized?: boolean } {
  if (!(e instanceof GobitError)) return { error: "Değerlendirme gönderilemedi. Lütfen tekrar deneyin." }
  if (e.status === 401) return { error: "Oturumunuzun süresi dolmuş; lütfen tekrar giriş yapın.", unauthorized: true }
  if (e.status === 409) return { error: "Bu uzmanı daha önce değerlendirdiniz." }
  if (e.status === 404) return { error: "Bu profil artık yayında değil." }
  if (e.status === 429) return { error: "Çok fazla deneme yapıldı; biraz sonra tekrar deneyin." }
  if (/own card/.test(e.message)) return { error: "Kendi profilinizi değerlendiremezsiniz." }
  if (e.status === 403) return { error: EXPERT_REVIEW_NOT_ELIGIBLE_MESSAGE }
  if (e.status === 422 && /işi seçin/.test(e.message)) return { error: "Lütfen değerlendirdiğiniz işi seçin." }
  return { error: "Değerlendirme gönderilemedi. Lütfen bilgileri kontrol edip tekrar deneyin." }
}
