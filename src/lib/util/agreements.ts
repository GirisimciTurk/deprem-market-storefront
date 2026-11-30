// Mesafeli satış belgeleri (dtm sozlesme.go): ödeme öncesi sepete göre
// düzenlenen Ön Bilgilendirme Formu ve Mesafeli Satış Sözleşmesi. Bu dosyadaki
// kararlar saftır; sunucu eylemi (lib/data/cart.ts) ve inceleme adımı
// (modules/checkout/components/review) aynı kararı verir.

export type AgreementKind = "pre_information" | "distance_sales"

export const AGREEMENT_KINDS: AgreementKind[] = ["pre_information", "distance_sales"]

export type Agreement = {
  kind: AgreementKind
  title: string
  version: string
  content_hash: string
  /** Arka ucun html/template ile çizdiği, güvenilir HTML. */
  body: string
  /** Saklanan (kabul edilmiş) kopyada dolu. */
  accepted_at?: string
}

/** Kabul edilen belgelerin özetleri, türüne göre: POST .../agreements gövdesinin `accepted`'ı. */
export type AcceptedHashes = Partial<Record<AgreementKind, string>>

/** Sepet değiştiği için metin yenilendi (gobit 409). */
export const AGREEMENTS_CHANGED_MESSAGE =
  "Sepetiniz değiştiği için sözleşme metni güncellendi; lütfen yeniden okuyup onaylayın."

/** Kabul başka bir nedenle kaydedilemedi: ödeme açılmaz. */
export const AGREEMENTS_ACCEPT_FAILED_MESSAGE =
  "Sözleşme onayınız kaydedilemedi; ödeme başlatılmadı. Lütfen birkaç saniye sonra tekrar deneyin."

/** Belgeler okunamadı: onay kutusu ve ödeme düğmesi kapalı kalır. */
export const AGREEMENTS_LOAD_FAILED_MESSAGE =
  "Ön Bilgilendirme Formu ve Mesafeli Satış Sözleşmesi şu anda yüklenemedi. Lütfen sayfayı yenileyin; sorun sürerse bizimle iletişime geçin."

/** Belgelerin özetleri, türüne göre (gösterilen metnin özetleri; kabulde geri gönderilir). */
export function acceptedHashesOf(docs: Pick<Agreement, "kind" | "content_hash">[]): AcceptedHashes {
  const out: AcceptedHashes = {}
  for (const d of docs) {
    if (d.content_hash) out[d.kind] = d.content_hash
  }

  return out
}

/** İki belgenin de özeti var mı: eksikse kabul gönderilmez (gobit 422 derdi). */
export function hasEveryAgreement(hashes: AcceptedHashes | null | undefined): hashes is Record<AgreementKind, string> {
  return !!hashes && AGREEMENT_KINDS.every((k) => typeof hashes[k] === "string" && hashes[k]!.length > 0)
}

type HeaderReader = { get(name: string): string | null }

/**
 * Alışverişçinin adresi: X-Forwarded-For'un ilk adımı, yoksa X-Real-IP; ikisi
 * de yoksa boş (gobit o zaman isteğin kendi adresini saklar).
 */
export function shopperIpFrom(h: HeaderReader): string {
  const first = (h.get("x-forwarded-for") ?? "").split(",")[0].trim()
  if (first) return first

  return (h.get("x-real-ip") ?? "").trim()
}

/** Kabul isteğinin sonucu (ödeme açılmadan önce). */
export type AcceptanceOutcome =
  | { ok: true }
  | { ok: false; agreementsChanged: boolean; error: string }

/**
 * Kabul isteğinin hatasından karar: 409 (sepet gösterildikten sonra değişti)
 * belgelerin yeniden okunup gösterilmesini ister; başka her hata ödemeyi
 * durdurur.
 */
export function acceptanceFailure(status: number | undefined): AcceptanceOutcome {
  if (status === 409) return { ok: false, agreementsChanged: true, error: AGREEMENTS_CHANGED_MESSAGE }

  return { ok: false, agreementsChanged: false, error: AGREEMENTS_ACCEPT_FAILED_MESSAGE }
}

type CartLike = {
  id?: string
  email?: string | null
  total?: number | null
  items?: { id?: string; variant_id?: string | null; quantity?: number; unit_price?: number; total?: number | null }[] | null
  shipping_methods?: { id?: string; shipping_option_id?: string | null; amount?: number | null }[] | null
  shipping_address?: Record<string, unknown> | null
  billing_address?: Record<string, unknown> | null
}

const ADDRESS_FIELDS = [
  "first_name",
  "last_name",
  "company",
  "address_1",
  "address_2",
  "city",
  "province",
  "postal_code",
  "country_code",
  "phone",
  "metadata",
] as const

function addressKey(a?: Record<string, unknown> | null) {
  if (!a) return null

  return ADDRESS_FIELDS.map((f) => a[f] ?? null)
}

/**
 * Belgelerin dayandığı sepet durumu (satırlar, teslimat, toplam, adresler,
 * e-posta). Değişirse belgeler yeniden okunur ve onay kaldırılır; gösterilen
 * metnin eski özeti sessizce gönderilmez.
 */
export function agreementsCartKey(cart: CartLike | null | undefined): string {
  if (!cart) return ""

  return JSON.stringify([
    cart.id ?? "",
    cart.email ?? "",
    cart.total ?? null,
    (cart.items ?? []).map((i) => [i.id, i.variant_id, i.quantity, i.unit_price, i.total ?? null]),
    (cart.shipping_methods ?? []).map((m) => [m.id, m.shipping_option_id ?? null, m.amount ?? null]),
    addressKey(cart.shipping_address),
    addressKey(cart.billing_address),
  ])
}

/** Kabul zamanı, Türkiye saatiyle: "30.11.2026 14:05". */
export function formatAcceptedAt(iso?: string | null): string {
  if (!iso) return ""
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ""

  return new Intl.DateTimeFormat("tr-TR", {
    timeZone: "Europe/Istanbul",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(d)
}
