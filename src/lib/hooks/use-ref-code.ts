"use client"

import { useEffect, useState } from "react"
import { foldRefCode, isRefCode, refCodeFromCookies, validRefCode } from "@lib/util/ref-code"

// Pazarlamacı referans kodu (dtm marketers.go): pazarlamacının paylaştığı başvuru
// bağlantısı (?ref=KOD) kodu 30 gün bu tarayıcıda tutar; satıcı başvurusu kodu
// gönderir, başvuru onaylanınca satıcı o pazarlamacıya bağlanır. Geçersiz ya da
// kullanılmayan kod sunucuda yok sayılır. Adreste kod yoksa middleware'in
// yazdığı dt_ref çerezi (lib/util/ref-code.ts) de okunur.

export { foldRefCode, isRefCode }

const KEY = "dtm_ref_code"
const TTL = 30 * 24 * 60 * 60 * 1000

/**
 * Adresteki ?ref= ile, yoksa dt_ref çerezindeki (en son gelinen bağlantının)
 * kodla, o da yoksa bu formun daha önce sakladığı kodla dolan, düzenlenebilir
 * referans kodu.
 */
export function useRefCode(): [string, (v: string) => void] {
  const [code, setCode] = useState("")
  useEffect(() => {
    const fresh =
      validRefCode(new URLSearchParams(window.location.search).get("ref")) ?? refCodeFromCookies(document.cookie)
    try {
      if (fresh) {
        localStorage.setItem(KEY, JSON.stringify({ code: fresh, until: Date.now() + TTL }))
        setCode(fresh)
        return
      }
      const kept = JSON.parse(localStorage.getItem(KEY) ?? "null") as { code?: string; until?: number } | null
      if (kept?.code && (kept.until ?? 0) > Date.now()) setCode(kept.code)
      else localStorage.removeItem(KEY)
    } catch {
      /* depolama kapalı: kod adresten/çerezden ya da elle */
      if (fresh) setCode(fresh)
    }
  }, [])
  return [code, setCode]
}
