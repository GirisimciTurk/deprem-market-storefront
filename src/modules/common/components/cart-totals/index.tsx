"use client"

import { convertToLocale } from "@lib/util/money"
import { getShippingQuote } from "@lib/data/cart"
import { deliveryLineLabel, isQuoteBlocked, isSellerDelivery } from "@lib/util/delivery"
import type { ShippingQuote, ShippingQuoteSeller } from "@lib/util/free-shipping"
import React from "react"

type CartTotalsProps = {
  totals: {
    total?: number | null
    subtotal?: number | null
    tax_total?: number | null
    currency_code: string
    item_subtotal?: number | null
    shipping_subtotal?: number | null
    discount_subtotal?: number | null
    id?: string | null
    shipping_methods?: { id: string }[] | null
  }
  /**
   * Sunucuda okunmuş kargo teklifi (sepet ve ödeme sayfası). Verilmezse
   * (undefined) teklif yöntem seçilmemişken istemciden okunur; sipariş
   * özetinde hiç okunmaz.
   */
  quote?: ShippingQuote | null
}

/** Teklifteki bir satıcı grubunun tutarı ya da durumu. */
function SellerFee({ seller, currency_code }: { seller: ShippingQuoteSeller; currency_code: string }) {
  if (seller.unserved) {
    return <span className="text-red-600 font-medium">Teslim edilemiyor</span>
  }
  if (seller.needs_address) {
    return <span className="text-ui-fg-muted">Teslimat ücreti adres girilince hesaplanır</span>
  }
  if (seller.free || seller.fee === 0) {
    return <span className="text-green-600 font-medium">Ücretsiz</span>
  }
  return <span>{convertToLocale({ amount: seller.fee, currency_code })}</span>
}

const CartTotals: React.FC<CartTotalsProps> = ({ totals, quote: serverQuote }) => {
  const {
    currency_code,
    total,
    tax_total,
    item_subtotal,
    shipping_subtotal,
    discount_subtotal,
    id: cartId,
    shipping_methods,
  } = totals

  // Sepet sayfasında henüz kargo YÖNTEMİ seçilmediği için shipping_subtotal 0'dır.
  // Müşteri kargoyu desiye (mağaza teslimatında ilin ücretine) göre ödediğinden,
  // seçim öncesi dtm'nin TAHMİNİNİ gösteririz (otoriter ücret yine checkout'ta
  // seçimle netleşir).
  const methodSelected = (shipping_methods?.length ?? 0) > 0
  const [fetchedQuote, setFetchedQuote] = React.useState<ShippingQuote | null>(null)

  React.useEffect(() => {
    if (serverQuote !== undefined || methodSelected || !cartId) return
    let active = true
    getShippingQuote(cartId)
      .then((r) => {
        if (active) setFetchedQuote(r)
      })
      .catch(() => {
        if (active) setFetchedQuote(null)
      })
    return () => {
      active = false
    }
  }, [cartId, methodSelected, item_subtotal, serverQuote])

  const quote = serverQuote !== undefined ? serverQuote : fetchedQuote
  const blocked = isQuoteBlocked(quote)
  const estimate = !methodSelected && quote ? { amount: quote.amount, free: quote.free && !blocked } : null
  // Mağaza teslimatı varsa satıcı satıcı döküm: hangi grubun kargoyla, hangisinin
  // mağazanın kendi aracıyla (hangi ile, kaça) gittiği.
  const breakdown = quote?.sellers.some(isSellerDelivery) ? quote.sellers : null

  // Kargo satırında gösterilecek değer.
  const renderShipping = () => {
    if (methodSelected) {
      return convertToLocale({ amount: shipping_subtotal ?? 0, currency_code })
    }
    if (estimate) {
      if (estimate.free) {
        return <span className="text-green-600 font-medium">Ücretsiz</span>
      }
      // Teslim edilemeyen ya da adres bekleyen tek grup: ücret yok, döküm nedenini yazar.
      if (blocked && estimate.amount === 0) {
        return <span className="text-ui-fg-muted">—</span>
      }
      return (
        <span>
          {convertToLocale({ amount: estimate.amount, currency_code })}{" "}
          <span className="text-ui-fg-muted text-xs">(tahmini)</span>
        </span>
      )
    }
    // Tahmin yüklenene kadar mevcut shipping_subtotal (genelde 0).
    return convertToLocale({ amount: shipping_subtotal ?? 0, currency_code })
  }

  return (
    <div>
      <div className="flex flex-col gap-y-2 txt-medium text-ui-fg-subtle ">
        <div className="flex items-center justify-between">
          <span>Ara Toplam (kargo ve vergi hariç)</span>
          <span data-testid="cart-subtotal" data-value={item_subtotal || 0}>
            {convertToLocale({ amount: item_subtotal ?? 0, currency_code })}
          </span>
        </div>
        <div className="flex items-center justify-between">
          <span>{breakdown ? "Kargo ve teslimat" : "Kargo"}</span>
          <span data-testid="cart-shipping" data-value={shipping_subtotal || 0}>
            {renderShipping()}
          </span>
        </div>
        {breakdown && (
          <ul className="flex flex-col gap-y-1 pl-3 text-xs" data-testid="cart-shipping-breakdown">
            {breakdown.map((s, i) => (
              <li key={s.seller_id ?? `none-${i}`} className="flex items-start justify-between gap-x-3">
                <span>
                  {deliveryLineLabel(s)}
                  {s.seller_name && <span className="text-ui-fg-muted"> · {s.seller_name}</span>}
                </span>
                <span className="text-right">
                  <SellerFee seller={s} currency_code={currency_code} />
                </span>
              </li>
            ))}
          </ul>
        )}
        {!!discount_subtotal && (
          <div className="flex items-center justify-between">
            <span>İndirim</span>
            <span
              className="text-ui-fg-interactive"
              data-testid="cart-discount"
              data-value={discount_subtotal || 0}
            >
              -{" "}
              {convertToLocale({
                amount: discount_subtotal ?? 0,
                currency_code,
              })}
            </span>
          </div>
        )}
        <div className="flex justify-between">
          <span className="flex gap-x-1 items-center ">KDV</span>
          <span data-testid="cart-taxes" data-value={tax_total || 0}>
            {convertToLocale({ amount: tax_total ?? 0, currency_code })}
          </span>
        </div>
      </div>
      <div className="h-px w-full border-b border-gray-200 my-4" />
      <div className="flex items-center justify-between text-ui-fg-base mb-2 txt-medium ">
        <span>Toplam (KDV dahil)</span>
        <span
          className="txt-xlarge-plus"
          data-testid="cart-total"
          data-value={total || 0}
        >
          {convertToLocale({
            // Yöntem seçilmeden tahmini kargo gösteriyorsak toplama dahil et.
            amount:
              !methodSelected && estimate && !estimate.free
                ? (total ?? 0) + estimate.amount
                : total ?? 0,
            currency_code,
          })}
        </span>
      </div>
      <div className="h-px w-full border-b border-gray-200 mt-4" />
    </div>
  )
}

export default CartTotals
