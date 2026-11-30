import { isOwnOrder, retrieveOrder } from "@lib/data/orders"
import { retrieveCustomer } from "@lib/data/customer"
import { listOrderDeliveries } from "@lib/data/delivery"
import { listOrderAgreements } from "@lib/data/agreements"
import OrderCompletedTemplate from "@modules/order/templates/order-completed-template"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import { Metadata } from "next"
import React from "react"
import { getTranslations } from "next-intl/server"

type Props = {
  params: Promise<{ id: string }>
  searchParams: Promise<{ token?: string | string[] }>
}
export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("metadata")
  return {
    title: t("orderConfirmedTitle"),
    description: t("orderConfirmedDescription"),
    robots: { index: false, follow: false },
  }
}

/**
 * Ödeme sonrası ve sipariş e-postasının bağlantısı
 * ({STOREFRONT_URL}/order/{id}/confirmed?token=…). Middleware e-postanın
 * jetonunu sipariş jetonları çerezine yazıp jetonsuz adrese yönlendirir;
 * çerez yazılamadıysa adresteki jeton doğrudan kullanılır.
 */
export default async function OrderConfirmedPage(props: Props) {
  const params = await props.params
  const { token } = await props.searchParams
  const given = (Array.isArray(token) ? token[0] : token)?.trim() || undefined
  const [order, customer] = await Promise.all([
    retrieveOrder(params.id, given).catch(() => null),
    retrieveCustomer().catch(() => null),
  ])

  // Sipariş okunamadıysa (jeton yok/eskimiş, ağ hatası) başarı ekranı
  // gösterilmez: ödemenin sonucu burada bilinmiyor. Nereden bakılacağı yazılır.
  if (!order) {
    return (
      <div
        className="flex flex-col gap-y-5 items-center justify-center min-h-[calc(100vh-64px)] px-4 text-center"
        data-testid="order-unavailable"
      >
        <h1 className="text-2xl font-bold text-gray-900">Siparişiniz görüntülenemedi</h1>
        <p className="max-w-md text-base text-gray-600 leading-relaxed">
          Bu sayfada sipariş bilgilerinize şu anda ulaşamadık. Siparişinizin durumunu hesabınızdaki
          Siparişlerim sayfasından kontrol edebilirsiniz; sipariş onayı ve ayrıntıları için e-postanızı
          (gereksiz/spam klasörü dahil) kontrol edin.
        </p>
        <div className="mt-2 flex flex-col sm:flex-row gap-3">
          <LocalizedClientLink
            href="/account/orders"
            className="bg-brand-600 hover:bg-brand-700 text-white font-bold py-2.5 px-6 rounded-lg shadow-sm transition-all"
          >
            Siparişlerim
          </LocalizedClientLink>
          <LocalizedClientLink
            href="/siparis-takip"
            className="border border-gray-300 hover:bg-gray-50 text-gray-700 font-semibold py-2.5 px-6 rounded-lg transition-all"
          >
            Sipariş takibi
          </LocalizedClientLink>
        </div>
      </div>
    )
  }

  // Oturum açık ve sipariş bu müşterinin değilse (misafir siparişi ya da
  // başka hesabınki) "Bu siparişi hesabıma ekle" (gobit ADR 0450). gobit'in
  // vitrin siparişi müşteri kimliği taşımaz; sahiplik gobit'e jetonsuz okumayla
  // sorulur. Bilinemediyse (null) düğme gösterilmez.
  const claimable = !!customer && (await isOwnOrder(order.id)) === false

  // Mağaza teslimatları (oturumlu müşteride; misafirde boş): teslimat satırı
  // taşıyıcı adı yerine bunları yazar.
  // Saklanan sözleşmeler, siparişi okuyan kimlikle (oturum ya da sipariş jetonu).
  const [deliveries, agreements] = await Promise.all([
    customer ? listOrderDeliveries(order.id) : Promise.resolve([]),
    listOrderAgreements(order.id, given),
  ])

  return (
    <OrderCompletedTemplate order={order} claimable={claimable} deliveries={deliveries} agreements={agreements} />
  )
}
