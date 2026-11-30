import { TriangleAlert } from "lucide-react"

import { deliveryProblems } from "@lib/util/delivery"
import type { ShippingQuote } from "@lib/util/free-shipping"

// Kargo teklifinin mağaza teslimatı sorunları: bir mağaza sepetin iline
// gitmiyorsa (unserved) sepet teslim edilemez, arka uç teslimat seçeneği
// sunmaz; burada nedeni açıkça yazılır. Adres bekleyen mağaza teslimatı
// (needs_address) yalnız bilgi notudur; sepette o not tutarların yanında
// (cart-totals) yazdığı için yalnız ödeme adımında gösterilir. Kanca yok:
// sunucu ve istemci bileşenlerinde kullanılabilir.

export default function DeliveryQuoteNotice({
  quote,
  context,
}: {
  quote: ShippingQuote | null | undefined
  context: "cart" | "checkout"
}) {
  const problems = deliveryProblems(quote)
  if (!problems.length) return null

  const unserved = problems.filter((p) => p.kind === "unserved")
  const waiting = problems.filter((p) => p.kind === "needs_address")

  return (
    <div className="flex flex-col gap-2" data-testid="delivery-quote-notice">
      {unserved.length > 0 && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          <TriangleAlert size={18} className="mt-0.5 flex-shrink-0" />
          <div className="flex flex-col gap-1">
            {unserved.map((p) => (
              <p key={p.seller_id ?? p.seller_name} className="font-semibold">
                {p.message}
              </p>
            ))}
            <p>
              {context === "cart"
                ? "Bu ürünlerle sipariş verilemez. Ödeme adımında farklı bir teslimat adresi seçin ya da bu mağazanın ürünlerini sepetten çıkarın."
                : "Bu adrese teslimat seçeneği yok. Farklı bir teslimat adresi seçin ya da bu mağazanın ürünlerini sepetten çıkarın."}
            </p>
          </div>
        </div>
      )}
      {context === "checkout" && waiting.length > 0 && unserved.length === 0 && (
        <p className="rounded-lg border border-gray-200 bg-gray-50 px-4 py-2 text-xs text-gray-600">
          {waiting.length === 1 ? `${waiting[0].seller_name}: ` : ""}Teslimat ücreti adres girilince hesaplanır
        </p>
      )}
    </div>
  )
}
