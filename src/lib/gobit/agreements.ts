import "server-only"
import { headers as nextHeaders } from "next/headers"

import { GobitError, gobitData } from "@lib/gobit/client"
import {
  AGREEMENTS_ACCEPT_FAILED_MESSAGE,
  acceptanceFailure,
  hasEveryAgreement,
  shopperIpFrom,
  type AcceptanceOutcome,
  type AcceptedHashes,
  type Agreement,
} from "@lib/util/agreements"

// dtm'nin mesafeli satış belgeleri (/store/v1/dtm/carts/{id}/agreements):
// alışverişçinin gördüğü metnin kabulü, ödeme oturumu açılmadan ÖNCE gobit'e
// yazılır (adres ve tarayıcıyla). Sunucu eylemi değildir; ödemeyi açan eylem
// (lib/data/cart.ts) çağırır.

/**
 * Gösterilen belgelerin kabulünü kaydeder. Özetlerden biri eksikse istek
 * gönderilmez; 409 (sepet değişti) belgelerin yeniden gösterilmesini ister.
 */
export async function acceptCartAgreements(
  cartId: string,
  accepted: AcceptedHashes | null | undefined,
  headers: Record<string, string>
): Promise<AcceptanceOutcome> {
  if (!hasEveryAgreement(accepted)) {
    return {
      ok: false,
      agreementsChanged: true,
      error: "Ön Bilgilendirme Formu ve Mesafeli Satış Sözleşmesi onaylanmadan ödeme başlatılamaz.",
    }
  }

  let ip = ""
  let userAgent = ""
  try {
    const h = await nextHeaders()
    ip = shopperIpFrom(h)
    userAgent = h.get("user-agent") ?? ""
  } catch {
    // İstek bağlamı yoksa gobit isteğin kendi adresini ve tarayıcısını saklar.
  }

  try {
    await gobitData<Agreement[]>(`/store/v1/dtm/carts/${encodeURIComponent(cartId)}/agreements`, {
      method: "POST",
      headers,
      body: {
        accepted: { pre_information: accepted.pre_information, distance_sales: accepted.distance_sales },
        ip,
        user_agent: userAgent,
      },
    })

    return { ok: true }
  } catch (e) {
    if (e instanceof GobitError) return acceptanceFailure(e.status)

    return { ok: false, agreementsChanged: false, error: AGREEMENTS_ACCEPT_FAILED_MESSAGE }
  }
}
