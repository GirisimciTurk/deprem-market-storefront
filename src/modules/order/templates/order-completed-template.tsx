import { Heading } from "@modules/common/components/ui"
import { cookies as nextCookies } from "next/headers"

import CartTotals from "@modules/common/components/cart-totals"
import Help from "@modules/order/components/help"
import Items from "@modules/order/components/items"
import OnboardingCta from "@modules/order/components/onboarding-cta"
import OrderDetails from "@modules/order/components/order-details"
import ShippingDetails from "@modules/order/components/shipping-details"
import PaymentDetails from "@modules/order/components/payment-details"
import OrderAgreements from "@modules/order/components/order-agreements"
import TransferRequestForm from "@modules/account/components/transfer-request-form"
import type { ShopperDelivery } from "@lib/util/delivery"
import type { Agreement } from "@lib/util/agreements"
import { StoreOrder } from "types/store"

type OrderCompletedTemplateProps = {
  order: StoreOrder
  /** Oturumdaki müşteri bu siparişi hesabına ekleyebilir (devir talebi). */
  claimable?: boolean
  /** dtm'nin mağaza teslimatları (oturumlu müşteride); teslimat satırını yazar. */
  deliveries?: ShopperDelivery[]
  /** Ödeme öncesi onaylanıp saklanan belgeler (Ön Bilgilendirme, Mesafeli Satış). */
  agreements?: Agreement[]
}

export default async function OrderCompletedTemplate({
  order,
  claimable = false,
  deliveries = [],
  agreements = [],
}: OrderCompletedTemplateProps) {
  const cookies = await nextCookies()

  const isOnboarding = cookies.get("_dt_onboarding")?.value === "true"

  return (
    <div className="py-6 min-h-[calc(100vh-64px)]">
      <div className="content-container flex flex-col justify-center items-center gap-y-10 max-w-4xl h-full w-full">
        {isOnboarding && <OnboardingCta orderId={order.id} />}
        <div
          className="flex flex-col gap-4 max-w-4xl h-full bg-white w-full py-10"
          data-testid="order-complete-container"
        >
          <Heading
            level="h1"
            className="flex flex-col gap-y-3 text-ui-fg-base text-3xl mb-4"
          >
            <span>Teşekkürler!</span>
            <span>Siparişiniz başarıyla oluşturuldu.</span>
          </Heading>
          <OrderDetails order={order} />
          {claimable && <TransferRequestForm orderId={order.id} />}
          <Heading level="h2" className="flex flex-row text-3xl-regular">
            Özet
          </Heading>
          <Items order={order} />
          <CartTotals totals={order} />
          <ShippingDetails order={order} deliveries={deliveries} />
          <PaymentDetails order={order} />
          <OrderAgreements agreements={agreements} />
          <Help />
        </div>
      </div>
    </div>
  )
}
