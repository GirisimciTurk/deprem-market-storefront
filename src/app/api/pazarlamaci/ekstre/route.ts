import { NextRequest } from "next/server"
import { gobitResponse } from "@lib/gobit/client"
import { getMarketerHeaders } from "@lib/data/cookies"
import { isStatementMonth, statementCsvResponse } from "@lib/util/marketer"

export const dynamic = "force-dynamic"

/**
 * GET /api/pazarlamaci/ekstre?month=YYYY-AA
 *
 * Pazarlamacının aylık ekstresi (Excel'in açtığı CSV). Oturum çerezi vitrinde
 * kalır: istek gobit'e (/store/v1/dtm/marketer/statement.csv) sunucudan, çerez
 * Cookie başlığıyla iletilir; dosya Content-Disposition'ıyla geri akıtılır.
 * Oturum yoksa giriş sayfasına yönlenir. Ay verilmezse gobit içinde bulunulan
 * ayı (İstanbul) verir.
 */
export async function GET(request: NextRequest) {
  const month = request.nextUrl.searchParams.get("month")
  const country = /^[a-z]{2}$/.test(request.nextUrl.searchParams.get("country") ?? "")
    ? request.nextUrl.searchParams.get("country")!
    : "tr"
  const panel = `/${country}/pazarlamaci`
  const login = `${panel}/giris?redirect=${encodeURIComponent(panel)}`

  if (month !== null && !isStatementMonth(month)) return statementCsvResponse(null, login, { badMonth: true })

  const headers = await getMarketerHeaders()
  if (!headers.cookie) return statementCsvResponse(null, login)

  const upstream = await gobitResponse("/store/v1/dtm/marketer/statement.csv", {
    headers: { ...headers, Accept: "text/csv" },
    query: { month: month ?? undefined },
    cache: "no-store",
  }).catch(() => undefined)

  return upstream === undefined
    ? new Response("Ekstre şu an hazırlanamadı. Lütfen biraz sonra tekrar deneyin.", {
        status: 502,
        headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" },
      })
    : statementCsvResponse(upstream, login)
}
