import { listOrderDeliveries } from "@lib/data/delivery"
import { listOrderAgreements } from "@lib/data/agreements"
import { retrieveOrder } from "@lib/data/orders"
import OrderDetailsTemplate from "@modules/order/templates/order-details-template"
import { Metadata } from "next"
import { notFound } from "next/navigation"
import { getTranslations } from "next-intl/server"

type Props = {
  params: Promise<{ id: string }>
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const params = await props.params
  const order = await retrieveOrder(params.id).catch(() => null)

  if (!order) {
    notFound()
  }

  const t = await getTranslations("metadata")

  return {
    title: t("orderDetailTitle", { id: order.display_id ?? "" }),
    description: t("orderDetailDescription"),
  }
}

export default async function OrderDetailPage(props: Props) {
  const params = await props.params
  // Mağaza teslimatları (oturumla; kargoyla gidenler listede yok) siparişle paralel.
  // Saklanan sözleşmeler siparişle aynı kimlikle (oturum ya da sipariş jetonu) okunur.
  const [order, deliveries, agreements] = await Promise.all([
    retrieveOrder(params.id).catch(() => null),
    listOrderDeliveries(params.id),
    listOrderAgreements(params.id),
  ])

  if (!order) {
    notFound()
  }

  return <OrderDetailsTemplate order={order} deliveries={deliveries} agreements={agreements} />
}
