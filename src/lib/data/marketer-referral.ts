"use server"

import { GobitError, gobitData, gobitResponse } from "@lib/gobit/client"
import { referralClaimSettled, referralErrorMessage } from "@lib/util/marketer"
import { validRefCode } from "@lib/util/ref-code"
import { getAuthHeaders, getRefCode, removeRefCode } from "./cookies"

// Kurumsal referans (dtm pazarlamaci.go): oturum açık müşteri bir pazarlamacının
// koduyla programın süresince o pazarlamacıya bağlanır; ilk bağlantı geçerli.
// Misafirin kodu sepetin metadata'sıyla (cart.ts) gider.

export type BuyerReferral = {
  marketer_name: string
  ref_code: string
  source: "account" | "checkout" | "operator"
  linked_at: string
  expires_at: string
  created?: boolean
}

const PATH = "/store/v1/dtm/marketer-referral"

/** Müşterinin bağlı olduğu pazarlamacı; bağlı değilse ya da oturum yoksa null. */
export async function retrieveMarketerReferral(): Promise<BuyerReferral | null> {
  const headers = await getAuthHeaders()
  if (!headers.cookie) return null
  return gobitData<BuyerReferral>(PATH, { headers, cache: "no-store" }).catch((e) => {
    if (e instanceof GobitError && (e.status === 404 || e.status === 401)) return null
    throw e
  })
}

async function post(code: string, headers: Record<string, string>): Promise<{ status: number; referral?: BuyerReferral }> {
  const res = await gobitResponse(PATH, { method: "POST", headers, body: { code } })
  if (!res.ok) return { status: res.status }
  const body = (await res.json().catch(() => null)) as { data?: BuyerReferral } | null
  return { status: res.status, referral: body?.data }
}

/** Müşterinin elle girdiği kodla bağlanma. */
export async function linkMarketerReferral(
  raw: string
): Promise<{ referral?: BuyerReferral; error?: string }> {
  const code = validRefCode(raw)
  if (!code) return { error: referralErrorMessage(422) }
  const headers = await getAuthHeaders()
  if (!headers.cookie) return { error: referralErrorMessage(401) }
  try {
    const { status, referral } = await post(code, headers)
    if (!referral) return { error: referralErrorMessage(status) }
    await removeRefCode()
    return { referral }
  } catch {
    return { error: referralErrorMessage(0) }
  }
}

/**
 * dt_ref çerezindeki kodu (pazarlamacı bağlantısıyla gelinmişse) oturum açık
 * müşteri için bir kez gönderir; sonuç kesinse (bağlandı, zaten bağlı, kod
 * bilinmiyor/geçersiz) çerezi siler. Hatalar sessizce yutulur. Girişten,
 * kayıt onayından ve hesap sayfasından çağrılır.
 */
export async function claimMarketerReferral(): Promise<BuyerReferral | null> {
  const code = await getRefCode()
  if (!code) return null
  const headers = await getAuthHeaders()
  if (!headers.cookie) return null
  try {
    const { status, referral } = await post(code, headers)
    if (referralClaimSettled(status)) await removeRefCode()
    return referral ?? null
  } catch {
    return null
  }
}
