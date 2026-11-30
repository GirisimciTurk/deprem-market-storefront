import { Metadata } from "next"
import { getLocale, getTranslations } from "next-intl/server"
import LocalizedClientLink from "@modules/common/components/localized-client-link"

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("metadata")
  return {
    title: t("deliveryReturnsTitle"),
    description: t("deliveryReturnsDescription"),
  }
}

export default async function TeslimatIadePage() {
  const isTr = (await getLocale()) === "tr"

  if (!isTr) {
    return (
      <div className="content-container max-w-4xl py-16 px-4 sm:px-6 lg:px-8">
        <h1 className="text-3xl font-extrabold text-ui-fg-base tracking-tight mb-8">
          Delivery and Returns
        </h1>
        <div className="prose prose-slate max-w-none text-ui-fg-subtle space-y-6">
          <p>
            Orders are prepared and shipped by the store selling the product. You may withdraw within 14 days of delivery without giving any reason.
          </p>
          <p>
            depremtek.market is a marketplace operated by <strong>DEV YAPIMCILIK YAYINCILIK SAN. TİC. LTD. ŞTİ.</strong>; the seller of each product is the store shown on the product page.
          </p>
          <p>
            Please switch to Turkish to read the detailed terms.
          </p>
          <div className="pt-8">
            <LocalizedClientLink href="/" className="text-brand-600 hover:underline font-semibold">
              &larr; Ana Sayfaya Dön
            </LocalizedClientLink>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="content-container max-w-4xl py-16 px-4 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-extrabold text-ui-fg-base tracking-tight mb-2">
        Teslimat ve İade Koşulları
      </h1>
      <p className="text-ui-fg-muted mb-8 text-sm">Kargo Süreçleri ve İade Hakkı Bilgilendirmesi</p>

      <div className="text-ui-fg-subtle space-y-6 text-sm sm:text-base leading-relaxed">
        <section className="bg-brand-50 p-5 rounded-lg border border-brand-100 text-sm">
          <p>
            <strong>depremtek.market bir pazaryeridir</strong> ve 6563 sayılı Kanun kapsamında{" "}
            <strong>aracı hizmet sağlayıcı</strong> olarak hizmet verir. Her ürünün satıcısı, ürün
            sayfasında adı gösterilen mağazadır. Siparişinize özel Ön Bilgilendirme Formu ve Mesafeli
            Satış Sözleşmesi, ödeme adımında satıcının bilgileriyle birlikte gösterilir.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-bold text-ui-fg-base mb-3 border-b pb-2">1. Teslimat Süreçleri</h2>
          <p className="mb-2">
            Siparişleriniz, ürünü satan mağaza tarafından hazırlanarak kargoya verilir; bazı mağazalar belirli illere kendi araçlarıyla teslim eder. Tahmini hazırlık ve teslim süresi ürün sayfasında belirtilir. Özel kampanya veya mücbir sebep durumlarında bu süre değişiklik gösterebilir.
          </p>
          <p>
            Kargoya teslim edilen siparişlerin takibi için sisteme kayıtlı e-posta adresinize bir kargo takip bağlantısı gönderilmektedir. Ayrıca hesabınız üzerinden sipariş geçmişinizi ziyaret ederek de kargo durumunuzu kontrol edebilirsiniz.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-bold text-ui-fg-base mb-3 border-b pb-2">2. Sipariş İptali</h2>
          <p>
            Kargoya henüz teslim edilmemiş olan siparişlerinizi tamamen veya kısmen iptal edebilirsiniz. İptal talebinizi <strong>bilgi@girisimciturk.com</strong> e-posta adresi üzerinden sipariş numaranızla birlikte bize iletmeniz yeterlidir. İptal edilen siparişlerin bedeli en geç 14 gün içinde ödeme yaptığınız karta iyzico üzerinden iade edilir; tutarın hesabınıza yansıma süresi bankanıza bağlıdır.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-bold text-ui-fg-base mb-3 border-b pb-2">3. İade Koşulları (Cayma Hakkı)</h2>
          <p className="mb-3">
            Tüketici Kanunu gereği, satın aldığınız ürünleri teslim aldığınız tarihten itibaren <strong>14 gün</strong> içerisinde hiçbir gerekçe göstermeksizin ve cezai şart ödemeksizin cayma hakkınızı kullanarak iade edebilirsiniz. Cayma hakkına ilişkin esaslar şunlardır:
          </p>
          <ul className="list-disc pl-6 space-y-2">
            <li>Ürünün niteliğine ve olağan kullanımına aykırı kullanımdan kaynaklanan değişiklik ve bozulmalardan alıcı sorumludur.</li>
            <li>Mesafeli Sözleşmeler Yönetmeliği&rsquo;nin 15. maddesinde sayılan hâllerde cayma hakkı kullanılamaz; örneğin teslimattan sonra koruyucu ambalajı açılmış, sağlık ve hijyen açısından iadesi uygun olmayan ürünler ile alıcının istekleri veya kişisel ihtiyaçları doğrultusunda hazırlanan ürünler.</li>
            <li>İade gönderimi satıcının belirttiği anlaşmalı kargo firması üzerinden yapıldığında kargo ücreti satıcıya aittir. Diğer kargo firmaları ile gönderilen iadelerin kargo ücreti göndericiye aittir.</li>
            <li>Cayma hakkı kullanılan ürünün bedeli, cayma bildiriminin satıcıya ulaştığı tarihten itibaren en geç 14 gün içinde ödeme yaptığınız karta iyzico üzerinden iade edilir; tutarın hesabınıza yansıma süresi bankanıza bağlıdır.</li>
          </ul>
        </section>

        <section>
          <h2 className="text-xl font-bold text-ui-fg-base mb-3 border-b pb-2">4. Hasarlı Ürün Teslimatı</h2>
          <p>
            Kargo paketini teslim alırken kontrol etmenizi önemle rica ederiz. Eğer pakette veya üründe dışarıdan görünen bir hasar mevcut ise, kargo görevlisine <strong>Hasar Tespit Tutanağı</strong> hazırlatmalı ve paketi teslim almadan geri göndermelisiniz. Hasarlı paket teslim alındığında kargo firmasının sorumluluğu sona ermektedir.
          </p>
        </section>

        <div className="pt-8 border-t">
          <LocalizedClientLink href="/" className="text-brand-600 hover:underline font-semibold">
            &larr; Ana Sayfaya Dön
          </LocalizedClientLink>
        </div>
      </div>
    </div>
  )
}
