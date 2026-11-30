import { Heading } from "@modules/common/components/ui"

import ItemsPreviewTemplate from "@modules/cart/templates/preview"
import DiscountCode from "@modules/checkout/components/discount-code"
import CartTotals from "@modules/common/components/cart-totals"
import Divider from "@modules/common/components/divider"
import type { ShippingQuote } from "@lib/util/free-shipping"
import { invoiceSummaryLines, readInvoiceInfo } from "@lib/util/tax-id"
import { StoreCart } from "types/store"

const CheckoutSummary = ({
  cart,
  shippingQuote,
}: {
  cart: StoreCart
  shippingQuote?: ShippingQuote | null
}) => {
  const invoiceLines = invoiceSummaryLines(readInvoiceInfo(cart.billing_address))

  return (
    <div className="sticky top-0 flex flex-col-reverse small:flex-col gap-y-8 py-8 small:py-0 ">
      <div className="w-full bg-white flex flex-col">
        <Divider className="my-6 small:hidden" />
        <Heading
          level="h2"
          className="flex flex-row text-3xl-regular items-baseline"
        >
          Sepetinizde
        </Heading>
        <Divider className="my-6" />
        <CartTotals totals={cart} quote={shippingQuote} />
        {invoiceLines.length > 0 && (
          <div className="flex flex-col gap-y-0.5 txt-small text-ui-fg-subtle mb-4" data-testid="checkout-invoice-summary">
            <span className="txt-small-plus text-ui-fg-base">Fatura bilgileri</span>
            {invoiceLines.map((l, i) => (
              <span key={i}>{l}</span>
            ))}
          </div>
        )}
        <ItemsPreviewTemplate cart={cart} />
        <div className="my-6">
          <DiscountCode cart={cart} />
        </div>
      </div>
    </div>
  )
}

export default CheckoutSummary
