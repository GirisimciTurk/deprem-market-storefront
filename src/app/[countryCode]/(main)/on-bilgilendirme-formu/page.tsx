import { Metadata } from "next"
import { getLocale, getTranslations } from "next-intl/server"
import LocalizedClientLink from "@modules/common/components/localized-client-link"

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("metadata")
  return {
    title: t("preInfoTitle"),
    description: t("preInfoDescription"),
  }
}

export default async function PreliminaryInfoPage() {
  const isTr = (await getLocale()) === "tr"

  if (!isTr) {
    return (
      <div className="content-container max-w-4xl py-16 px-4 sm:px-6 lg:px-8">
        <h1 className="text-3xl font-extrabold text-ui-fg-base tracking-tight mb-8">
          Preliminary Information Form
        </h1>
        <div className="prose prose-slate max-w-none text-ui-fg-subtle space-y-6">
          <p>
            This preliminary info form outlines your rights regarding purchases on our storefront.
          </p>
          <p>
            depremtek.market is a marketplace (intermediary service provider) operated by{" "}
            <strong>DEV YAPIMCILIK YAYINCILIK SAN. TİC. LTD. ŞTİ.</strong> Each product is sold by the
            store shown on the product page; the binding pre-information form and distance selling
            agreement are shown with the seller&rsquo;s details at checkout.
          </p>
          <p>
            Please switch to Turkish to read the official regulatory terms.
          </p>
          <div className="pt-8">
            <LocalizedClientLink href="/" className="text-brand-600 hover:underline font-semibold">
              &larr; Return to Home Page
            </LocalizedClientLink>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="content-container max-w-4xl py-16 px-4 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-extrabold text-ui-fg-base tracking-tight mb-2">
        Ön Bilgilendirme Formu
      </h1>
      <p className="text-ui-fg-muted mb-8 text-sm">Sipariş Öncesi Bilgilendirme Şartları</p>

      <div className="text-ui-fg-subtle space-y-6 text-sm sm:text-base leading-relaxed">
        <section className="bg-brand-50 p-5 rounded-lg border border-brand-100 text-sm space-y-2">
          <p>
            <strong>depremtek.market bir pazaryeridir.</strong> Platform, 6563 sayılı Elektronik
            Ticaretin Düzenlenmesi Hakkında Kanun kapsamında <strong>aracı hizmet sağlayıcı</strong>{" "}
            olarak satıcılar ile alıcıları buluşturur. Her ürünün satıcısı, ürün sayfasında adı
            gösterilen mağazadır.
          </p>
          <p>
            Bu sayfa genel bilgilendirme amaçlıdır. Her sipariş için bağlayıcı olan Ön Bilgilendirme
            Formu ve Mesafeli Satış Sözleşmesi, ödeme adımında satıcının unvanı, adresi ve iletişim
            bilgileriyle birlikte gösterilir ve onayınıza sunulur.
          </p>
        </section>

        <section className="bg-ui-bg-subtle p-6 rounded-lg border border-ui-border-base mb-6 space-y-3">
          <h2 className="text-lg font-bold text-ui-fg-base">1. Satıcı ve Platform Bilgileri</h2>
          <div className="text-sm">
            <p className="mb-3">
              <strong>Satıcı:</strong> Ürünü satışa sunan ve ürün sayfasında adı gösterilen mağaza.
              Satıcının unvanı, adresi ve iletişim bilgileri siparişe özel formda yer alır.
            </p>
            <p className="font-bold text-ui-fg-base mb-1">Platform işletmecisi (aracı hizmet sağlayıcı)</p>
            <p><strong>Unvan:</strong> DEV YAPIMCILIK YAYINCILIK SAN. TİC. LTD. ŞTİ.</p>
            <p><strong>Adres:</strong> Karşıyaka Mah. 612 Cad. No:50, Gölbaşı/Ankara</p>
            <p><strong>Telefon:</strong> +90 850 241 70 00</p>
            <p><strong>E-posta:</strong> bilgi@girisimciturk.com</p>
          </div>
        </section>

        <section>
          <h2 className="text-xl font-bold text-ui-fg-base mb-3 border-b pb-2">2. Sözleşme Konusu Ürün/Hizmetin Temel Nitelikleri ve Fiyatı</h2>
          <p>
            Sözleşme konusu mal veya hizmetin adı, miktarı, marka/modeli, rengi ve tüm vergiler dahil satış bedeli ürün sayfasında ve sipariş özeti ekranında belirtildiği gibidir. ALICI, sipariş vererek bu bedeli ödeme yükümlülüğü altına girdiğini kabul eder.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-bold text-ui-fg-base mb-3 border-b pb-2">3. Teslimat ve Kargo Bilgileri</h2>
          <p>
            Sipariş konusu ürünler, sipariş onayından itibaren yasal 30 günlük süreyi aşmamak koşulu ile ALICI'nın bildirdiği adrese gönderilir. Kargo ücreti ve teslimat şartları sipariş esnasında ALICI'ya sunulur ve onayına tabi tutulur.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-bold text-ui-fg-base mb-3 border-b pb-2">4. Cayma Hakkı</h2>
          <p>
            ALICI, ürünü teslim aldığı tarihten itibaren 14 gün içinde herhangi bir gerekçe göstermeksizin ve cezai şart ödemeksizin cayma hakkını kullanabilir. ALICI, ürünün niteliğine ve olağan kullanımına aykırı kullanımdan kaynaklanan değişiklik ve bozulmalardan sorumludur. Mesafeli Sözleşmeler Yönetmeliği&rsquo;nin 15. maddesinde sayılan hâllerde (örneğin teslimattan sonra koruyucu ambalajı açılmış, sağlık ve hijyen açısından iadesi uygun olmayan ürünler ile kişiye özel hazırlanan ürünler) cayma hakkı kullanılamaz. Cayma hakkı kullanımı durumunda iade kargo bedeli, SATICI'nın anlaşmalı olduğu kargo firması kullanıldığı takdirde SATICI tarafından karşılanır.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-bold text-ui-fg-base mb-3 border-b pb-2">5. Şikayet ve İtirazlar</h2>
          <p>
            Tüketiciler şikayet ve itirazlarını, Ticaret Bakanlığı tarafından her yıl belirlenen parasal sınırlar dahilinde, tüketicinin mal veya hizmeti satın aldığı veya ikametgahının bulunduğu yerdeki Tüketici Hakem Heyetine veya Tüketici Mahkemesine yapabilirler.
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
