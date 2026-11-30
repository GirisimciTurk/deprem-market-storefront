import { CreditCard } from "lucide-react"

/**
 * Ürün sayfasındaki ödeme bilgisi.
 *
 * Eskiden burada uydurma bir "Aylık X TL'den başlayan taksit" tutarı (fiyat ×
 * 1,05 / 12), eski ödeme sağlayıcısının oranlarından hesaplanan bir taksit tablosu ve her ürüne
 * aynı "… kapında!" tarihi veren bir kargo kutusu vardı. Taksit tutarı kartın
 * bankasına göre iyzico'nun ödeme sayfasında belli olur; teslimat
 * bilgisi gerçek veriden SellerDeliveryInfo'da gösterilir. Bu yüzden burada
 * yalnız tarafsız bir bilgi satırı kalır.
 */
export default function InstallmentCargoInfo() {
  return (
    <div className="flex flex-col gap-y-2.5 my-2" data-testid="payment-info">
      <span className="text-sm font-semibold text-gray-800">Ödeme Seçenekleri:</span>
      <div className="bg-white border border-gray-200 rounded-xl p-3.5 flex items-center gap-x-3 shadow-xs">
        <div className="bg-brand-50 p-2 rounded-lg border border-brand-100">
          <CreditCard className="w-5 h-5 text-brand-600" />
        </div>
        <div className="text-left">
          <span className="font-semibold text-gray-900 text-sm block">Taksit Seçenekleri</span>
          <span className="text-gray-500 text-xs font-medium block">
            Taksit seçenekleri ödeme adımında, iyzico ödeme sayfasında kartınıza göre gösterilir.
          </span>
        </div>
      </div>
    </div>
  )
}
