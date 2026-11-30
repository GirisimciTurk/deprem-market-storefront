import { getShippingQuote, refreshCartPrices, requoteShipping, retrieveCart } from "@lib/data/cart"
import { needsRequote } from "@lib/util/checkout"
import { retrieveCustomer } from "@lib/data/customer"
import CheckoutForm from "@modules/checkout/templates/checkout-form"
import CheckoutSummary from "@modules/checkout/templates/checkout-summary"
import TrackCheckoutStart from "@modules/checkout/components/track-checkout"
import { Metadata } from "next"
import { notFound } from "next/navigation"
import { getTranslations } from "next-intl/server"

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("metadata")
  return {
    title: t("checkoutTitle"),
    description: t("checkoutDescription"),
  }
}

export default async function Checkout() {
  // Ödeme adımından önce fiyatları güncelle → müşteri daima güncel fiyatı öder.
  // (refreshCartPrices kasıtlı olarak önce/bloklayıcı; sonra cart+customer paralel.)
  await refreshCartPrices()
  const [initialCart, customer] = await Promise.all([
    retrieveCart(undefined, undefined, { fresh: true }),
    retrieveCustomer(),
  ])

  if (!initialCart) {
    return notFound()
  }
  let cart = initialCart

  // Kargo teklifi: tutar dökümü (özet) ve mağaza teslimatının "bu ile teslim
  // etmiyor" uyarısı (teslimat adımı) aynı okumadan.
  let shippingQuote = cart.items?.length ? await getShippingQuote(cart.id) : null

  // Seçili teslimatın bedeli teklife uymuyorsa (adres/il ya da sepet sonradan
  // değişti) teslimat yeniden seçilir; özet ve toplam yeni bedelle okunur.
  if (needsRequote(shippingQuote, cart) && (await requoteShipping())) {
    const fresh = await retrieveCart(undefined, undefined, { fresh: true })
    if (fresh) {
      cart = fresh
      shippingQuote = await getShippingQuote(cart.id, true)
    }
  }

  return (
    <div className="grid grid-cols-1 small:grid-cols-[1fr_416px] content-container gap-x-40 py-12">
      <TrackCheckoutStart
        value={cart.total != null ? Math.round(Number(cart.total) * 100) : null}
        currency={cart.currency_code}
      />
      <div>
        <CheckoutForm cart={cart} customer={customer} shippingQuote={shippingQuote} />
      </div>
      <CheckoutSummary cart={cart} shippingQuote={shippingQuote} />
    </div>
  )
}
