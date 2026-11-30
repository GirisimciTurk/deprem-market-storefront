"use client"

import { X } from "lucide-react"
import { StoreOrder } from "types/store"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import Help from "@modules/order/components/help"
import Items from "@modules/order/components/items"
import OrderDetails from "@modules/order/components/order-details"
import OrderSummary from "@modules/order/components/order-summary"
import ShippingDetails from "@modules/order/components/shipping-details"
import ReturnRequest from "@modules/order/components/return-request"
import SellerShipments from "@modules/order/components/seller-shipments"
import OwnDeliveries from "@modules/order/components/own-deliveries"
import type { ShopperDelivery } from "@lib/util/delivery"
import type { Agreement } from "@lib/util/agreements"
import OrderAgreements from "@modules/order/components/order-agreements"
import React from "react"

type OrderDetailsTemplateProps = {
  order: StoreOrder
  /** Mağaza teslimatlı alt siparişler (müşterinin onayı ya da itirazı için). */
  deliveries?: ShopperDelivery[]
  /** Ödeme öncesi onaylanıp saklanan belgeler (Ön Bilgilendirme, Mesafeli Satış). */
  agreements?: Agreement[]
}

const OrderDetailsTemplate: React.FC<OrderDetailsTemplateProps> = ({
  order,
  deliveries = [],
  agreements = [],
}) => {
  return (
    <div className="flex flex-col justify-center gap-y-4">
      <div className="flex gap-2 justify-between items-center">
        <h1 className="text-2xl-semi">Sipariş detayları</h1>
        <LocalizedClientLink
          href="/account/orders"
          className="flex gap-2 items-center text-ui-fg-subtle hover:text-ui-fg-base"
          data-testid="back-to-overview-button"
        >
          <X size={16} /> Genel bakışa dön
        </LocalizedClientLink>
      </div>
      <div
        className="flex flex-col gap-4 h-full bg-white w-full"
        data-testid="order-details-container"
      >
        <OrderDetails order={order} showStatus />
        <Items order={order} />
        <ShippingDetails order={order} deliveries={deliveries} />
        <OwnDeliveries orderId={order.id} deliveries={deliveries} />
        <SellerShipments orderId={order.id} />
        <OrderSummary order={order} />
        <OrderAgreements agreements={agreements} />
        <ReturnRequest order={order} />
        <Help />
      </div>
    </div>
  )
}

export default OrderDetailsTemplate
