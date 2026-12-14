"use server"

import { gobitData, gobitFetch } from "@lib/gobit/client"
import { headers as nextHeaders } from "next/headers"
import { getAuthHeaders } from "./cookies"
import { toMyResellerApplication, type GobitApplication, type MyResellerApplication } from "@lib/gobit/adapt"

// Bayilik ve firma başvuruları dtm'ye (/store/v1/dtm/storefront-applications)
// gider; pazaryeri sözleşmeleri /store/v1/dtm/contracts'tan okunur. Başvuru
// geçerli bir VKN ya da TCKN ister (sağlama ile denetlenir).

export type { MyResellerApplication }

/** Müşterinin en yeni başvurusu (adresiyle eşleşen ya da hesabından açılan); yoksa null. */
export const getMyResellerApplication = async (): Promise<MyResellerApplication | null> => {
  const headers = await getAuthHeaders()
  if (!headers.cookie) return null

  const apps = await gobitData<GobitApplication[]>("/store/v1/dtm/reseller-applications/me", {
    headers,
    cache: "no-store",
  }).catch(() => [] as GobitApplication[])

  return apps[0] ? toMyResellerApplication(apps[0]) : null
}

export type SellerContract = { id: string; title: string; version: number; body: string; required?: boolean }

/** Etkin pazaryeri sözleşmeleri. */
export async function listSellerContracts(): Promise<SellerContract[]> {
  return gobitData<SellerContract[]>("/store/v1/dtm/contracts", { next: { revalidate: 300 } }).catch(() => [])
}

/** Bayilik (reseller) ya da firma (company) başvurusu. */
export async function submitApplication(input: {
  kind: "reseller" | "company"
  companyName: string
  contactName: string
  email: string
  phone: string
  taxId: string
  taxOffice?: string
  iban?: string
  city?: string
  note?: string
  /** Pazarlamacı referans kodu; onaylanınca satıcı o pazarlamacıya bağlanır. */
  refCode?: string
  contracts: SellerContract[]
  /** Ticari elektronik ileti izni: sözleşmelerden ayrı ve isteğe bağlı. */
  marketingConsent?: boolean
}): Promise<{ success: boolean; error: string | null }> {
  // Sözleşme kabulünün kanıtı ziyaretçinin adresi ve tarayıcısıdır: bu sunucu
  // isteği vekil olarak ilettiği için onları gobit'e geçirir (gobit güvendiği
  // vekil sayısına göre X-Forwarded-For'dan okur).
  const h = await nextHeaders()
  const forwarded = [h.get("x-forwarded-for"), h.get("x-real-ip")].filter(Boolean).join(", ")
  try {
    await gobitFetch("/store/v1/dtm/storefront-applications", {
      method: "POST",
      headers: {
        ...(await getAuthHeaders()),
        ...(forwarded ? { "X-Forwarded-For": forwarded } : {}),
        "User-Agent": h.get("user-agent") ?? "",
      },
      body: {
        kind: input.kind,
        company_name: input.companyName,
        contact_name: input.contactName,
        contact_email: input.email,
        contact_phone: input.phone,
        tax_id: input.taxId,
        tax_office: input.taxOffice ?? "",
        iban: input.iban ?? "",
        city: input.city ?? "",
        note: input.note ?? "",
        ref_code: input.refCode ?? "",
        contract_accepted: input.contracts.length > 0,
        contract_version: input.contracts.map((c) => `${c.id}:v${c.version}`).join(","),
        marketing_consent: input.marketingConsent === true,
      },
    })
    return { success: true, error: null }
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e)
    return {
      success: false,
      error: /tax id/i.test(msg) ? "Vergi numarası ya da TC kimlik numarası geçerli değil." : msg,
    }
  }
}
