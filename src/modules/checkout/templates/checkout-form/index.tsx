import { TriangleAlert } from "lucide-react"

import { listCartShippingMethods } from "@lib/data/fulfillment"
import { listCartPaymentMethods } from "@lib/data/payment"
import { isQuoteBlocked } from "@lib/util/delivery"
import type { ShippingQuote } from "@lib/util/free-shipping"
import { StoreCart, StoreCustomer } from "types/store"
import Addresses from "@modules/checkout/components/addresses"
import Payment from "@modules/checkout/components/payment"
import Review from "@modules/checkout/components/review"
import Shipping from "@modules/checkout/components/shipping"
import Divider from "@modules/common/components/divider"
import { Heading } from "@modules/common/components/ui"

/** Bir adımın verisi okunamadığında adımın yerine görünen açıklama. */
function StepLoadError({ title, message, testId }: { title: string; message: string; testId: string }) {
  return (
    <div className="bg-white">
      <Heading level="h2" className="flex flex-row text-3xl-regular gap-x-2 items-baseline mb-6">
        {title}
      </Heading>
      <div
        role="alert"
        data-testid={testId}
        className="flex items-start gap-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900"
      >
        <TriangleAlert size={18} className="mt-0.5 flex-shrink-0" />
        <p>{message}</p>
      </div>
      <Divider className="mt-8" />
    </div>
  )
}

export default async function CheckoutForm({
  cart,
  customer,
  shippingQuote = null,
}: {
  cart: StoreCart | null
  customer: StoreCustomer | null
  shippingQuote?: ShippingQuote | null
}) {
  if (!cart) {
    return null
  }

  // Okunamayan seçenekler (null) adımı sessizce gizlemez: adımın yerinde
  // nedeni ve ne yapılacağı yazılır. Boş liste (okundu, seçenek yok) adımın
  // kendisinde açıklanır.
  const [shippingMethods, paymentMethods] = await Promise.all([
    listCartShippingMethods(cart.id),
    listCartPaymentMethods(cart.region?.id ?? cart.region_id ?? ""),
  ])

  return (
    <div className="w-full grid grid-cols-1 gap-y-8">
      <Addresses cart={cart} customer={customer} />

      {shippingMethods ? (
        <Shipping cart={cart} availableShippingMethods={shippingMethods} shippingQuote={shippingQuote} />
      ) : (
        <StepLoadError
          title="Teslimat"
          testId="delivery-options-load-error"
          message="Teslimat seçenekleri şu anda yüklenemedi. Lütfen birkaç saniye sonra sayfayı yenileyin; sorun sürerse bizimle iletişime geçin. Sepetiniz ve adresiniz korunuyor."
        />
      )}

      {paymentMethods ? (
        <Payment cart={cart} availablePaymentMethods={paymentMethods} />
      ) : (
        <StepLoadError
          title="Ödeme"
          testId="payment-methods-load-error"
          message="Ödeme yöntemleri şu anda yüklenemedi. Lütfen birkaç saniye sonra sayfayı yenileyin; sorun sürerse bizimle iletişime geçin. Sepetiniz korunuyor."
        />
      )}

      {shippingMethods && paymentMethods && (
        <Review cart={cart} deliveryBlocked={isQuoteBlocked(shippingQuote)} />
      )}
    </div>
  )
}
