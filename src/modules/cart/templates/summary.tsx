"use client"

import { Button, Heading } from "@modules/common/components/ui"

import CartTotals from "@modules/common/components/cart-totals"
import Divider from "@modules/common/components/divider"
import DiscountCode from "@modules/checkout/components/discount-code"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import DeliveryQuoteNotice from "@modules/shipping/components/delivery-quote-notice"
import { isQuoteBlocked } from "@lib/util/delivery"
import type { ShippingQuote } from "@lib/util/free-shipping"
import { StoreCart } from "types/store"

type SummaryProps = {
  cart: StoreCart
  shippingQuote?: ShippingQuote | null
}

function getCheckoutStep(cart: StoreCart, blocked: boolean) {
  if (!cart?.shipping_address?.address_1 || !cart.email) {
    return "address"
  } else if (cart?.shipping_methods?.length === 0 || blocked) {
    // Teslim edilemeyen sepet ödemeye geçmez: teslimat adımı nedenini yazar.
    return "delivery"
  } else {
    return "payment"
  }
}

const Summary = ({ cart, shippingQuote = null }: SummaryProps) => {
  const step = getCheckoutStep(cart, isQuoteBlocked(shippingQuote))

  return (
    <div className="flex flex-col gap-y-4">
      <Heading level="h2" className="text-[2rem] leading-[2.75rem]">
        Özet
      </Heading>
      <DiscountCode cart={cart} />
      <Divider />
      <CartTotals totals={cart} quote={shippingQuote} />
      <DeliveryQuoteNotice quote={shippingQuote} context="cart" />
      <LocalizedClientLink
        href={"/checkout?step=" + step}
        data-testid="checkout-button"
      >
        <Button className="w-full h-10">Ödemeye Geç</Button>
      </LocalizedClientLink>
    </div>
  )
}

export default Summary
