import { Store, Truck } from "lucide-react"

import { getProductDelivery } from "@lib/data/delivery"
import { productDeliveryNotice, splitFees, type DeliveryFee } from "@lib/util/delivery"
import { convertToLocale } from "@lib/util/money"

// Ürünün teslimat bilgisi, fiyat ve "Sepete Ekle"nin altında. Yalnız gerçek
// veri: mağaza kendi aracıyla teslim ediyorsa satıcının teslim süresi, iller ve
// ücretler; kargo ürününde (ya da teslim şekli okunamazsa) tarih vermeyen genel
// cümle. Stokta olmayan üründe hiçbir teslimat vaadi çizilmez. Sunucu bileşeni;
// il listesinin tamamı <details> ile açılır, istemci JS'i gerekmez.

function FeeList({ fees, currencyCode }: { fees: DeliveryFee[]; currencyCode: string }) {
  return (
    <ul className="grid grid-cols-2 gap-x-4 gap-y-1">
      {fees.map((f) => (
        <li key={f.province} className="flex justify-between gap-2">
          <span>{f.province}</span>
          <span className="font-semibold text-gray-900">
            {f.fee === 0 ? "Ücretsiz" : convertToLocale({ amount: f.fee, currency_code: currencyCode })}
          </span>
        </li>
      ))}
    </ul>
  )
}

export default async function SellerDeliveryInfo({
  productId,
  currencyCode,
  inStock,
  cargoLeadDays,
}: {
  productId: string
  currencyCode: string
  /** Satın alınabilir varyant var mı; yoksa teslimat bilgisi gösterilmez. */
  inStock: boolean
  /** Satıcının ürüne girdiği kargoya veriliş süresi (metadata.delivery_days). */
  cargoLeadDays?: unknown
}) {
  if (!inStock) return null

  const delivery = await getProductDelivery(productId)
  const notice = productDeliveryNotice({ delivery, inStock, cargoLeadDays })
  if (!notice) return null

  if (notice.kind === "cargo") {
    return (
      <div
        className="flex items-start gap-3 rounded-lg border border-gray-200 bg-white px-4 py-3 text-sm text-gray-700"
        data-testid="cargo-delivery-info"
      >
        <Truck size={18} className="mt-0.5 flex-shrink-0 text-brand-600" />
        <div className="flex flex-col gap-0.5">
          <p>{notice.text}</p>
          {notice.leadLine && <p className="text-xs text-gray-500">{notice.leadLine}</p>}
        </div>
      </div>
    )
  }

  // Mağaza teslimatı (notice yalnız teslim şekli okunduysa "seller" olur).
  if (!delivery) return null
  const seller = notice.seller

  if (!notice.active) {
    return (
      <div
        className="flex items-start gap-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800"
        data-testid="seller-delivery-info"
      >
        <Store size={18} className="mt-0.5 flex-shrink-0" />
        <p>
          Bu ürünü <span className="font-semibold">{seller}</span> kendi aracıyla teslim eder; mağaza şu anda
          teslimat yapmıyor.
        </p>
      </div>
    )
  }

  const { shown, rest } = splitFees(delivery.fees)

  return (
    <div
      className="flex flex-col gap-2 rounded-lg border border-gray-200 bg-white px-4 py-3 text-sm text-gray-700"
      data-testid="seller-delivery-info"
    >
      <div className="flex items-start gap-3">
        <Store size={18} className="mt-0.5 flex-shrink-0 text-brand-600" />
        <div className="flex flex-col gap-0.5">
          <p>
            Bu ürünü <span className="font-semibold text-gray-900">{seller}</span> kendi aracıyla teslim eder
          </p>
          {notice.leadLine && <p className="text-xs text-gray-500">{notice.leadLine}</p>}
          {delivery.free_threshold !== null && delivery.free_threshold !== undefined && (
            <p className="text-xs text-green-700">
              {delivery.free_threshold === 0
                ? "Ücretsiz teslimat"
                : `Ücretsiz teslimat: ${convertToLocale({
                    amount: delivery.free_threshold,
                    currency_code: currencyCode,
                  })} ve üzeri`}
            </p>
          )}
        </div>
      </div>

      {delivery.fees.length > 0 ? (
        <div className="pl-[30px] text-xs">
          <p className="mb-1 font-medium text-gray-900">Teslim edilen iller</p>
          <FeeList fees={shown} currencyCode={currencyCode} />
          {rest.length > 0 && (
            <details className="mt-1 group">
              <summary className="cursor-pointer list-none font-semibold text-brand-600 hover:text-brand-500 group-open:hidden">
                Tüm iller ({delivery.fees.length})
              </summary>
              <div className="mt-1">
                <FeeList fees={rest} currencyCode={currencyCode} />
              </div>
            </details>
          )}
          <p className="mt-1 text-gray-500">Listede olmayan illere teslimat yapılmaz.</p>
        </div>
      ) : null}
    </div>
  )
}
