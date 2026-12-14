import { Metadata } from "next"
import { getLocale, getTranslations } from "next-intl/server"
import LocalizedClientLink from "@modules/common/components/localized-client-link"

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("metadata")
  return {
    title: t("aboutTitle"),
    description: t("aboutDescription"),
  }
}

export default async function HakkimizdaPage() {
  const isTr = (await getLocale()) === "tr"

  if (!isTr) {
    return (
      <div className="content-container max-w-4xl py-16 px-4 sm:px-6 lg:px-8">
        <h1 className="text-3xl font-extrabold text-ui-fg-base tracking-tight mb-8">
          About Us
        </h1>
        <div className="prose prose-slate max-w-none text-ui-fg-subtle space-y-6">
          <p>
            depremtek.com is a marketplace where stores offer emergency kits and disaster-preparedness equipment for families and institutions. Each product is sold by the store named on its product page; certificates and documents added by the seller are shown there, and those reviewed by the platform carry a “Verified” badge.
          </p>
          <h2 className="text-xl font-bold text-ui-fg-base">Part of the Girişimci Türk Ecosystem</h2>
          <p>
            depremtek.com is the marketplace of the <strong>Earthquake Technologies</strong> project in the <strong>Girişimci Türk</strong> ecosystem, operated by <strong>DEV YAPIMCILIK YAYINCILIK SAN. TİC. LTD. ŞTİ.</strong>
          </p>
          <p>
            Earthquake Technologies develops solutions used before, during and after earthquakes with one goal: surviving the anticipated major Istanbul earthquake with <strong>zero casualties</strong>. depremtek.com is the marketplace where stores offering disaster-preparedness products and services meet you.
          </p>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-2 text-sm bg-ui-bg-subtle border border-ui-border-base rounded-xl px-4 py-3 not-prose">
            <a href="https://girisimciturk.com" target="_blank" rel="noreferrer" className="font-bold text-ui-fg-base hover:text-brand-600">Girişimci Türk</a>
            <span className="text-ui-fg-muted">›</span>
            <a href="https://girisimciturk.com/ekyp/deprem-teknolojileri/" target="_blank" rel="noreferrer" className="font-bold text-ui-fg-base hover:text-brand-600">Earthquake Technologies</a>
            <span className="text-ui-fg-muted">›</span>
            <span className="font-bold text-brand-600">depremtek.com</span>
          </div>
          <p className="text-xs text-ui-fg-muted">
            Operated by <strong>DEV YAPIMCILIK YAYINCILIK SAN. TİC. LTD. ŞTİ.</strong>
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
      {/* Hero Header */}
      <div className="relative rounded-2xl overflow-hidden mb-12 bg-gradient-to-r from-brand-800 to-brand-650 p-8 sm:p-12 text-white shadow-lg">
        <div className="absolute inset-0 opacity-10 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-brand-300 via-brand-900 to-black"></div>
        <div className="relative z-10">
          <span className="text-brand-200 text-xs font-semibold tracking-wider uppercase bg-brand-900/50 px-3 py-1 rounded-full border border-brand-700/50">Biz Kimiz?</span>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight mt-4 mb-2">
            depremtek.com
          </h1>
          <p className="text-brand-100 text-sm sm:text-base max-w-xl">
            Güvenli yarınlar ve afet bilinci yüksek bir toplum için deprem hazırlığını kolaylaştıran pazaryeri.
          </p>
        </div>
      </div>

      <div className="text-ui-fg-subtle space-y-8 text-sm sm:text-base leading-relaxed">
        <section>
          <h2 className="text-xl font-bold text-ui-fg-base mb-3 border-b pb-2">Misyonumuz</h2>
          <p>
            depremtek.com olarak, Türkiye'nin deprem kuşağında yer alan bir ülke olduğu gerçeğinden yola çıkarak, her hanenin ve iş yerinin deprem ile diğer doğal afetlere karşı hazırlıklı olmasını sağlamayı kendimize görev ediniyoruz. En kritik ilk 72 saatte hayatta kalmayı ve ihtiyaç duyulan malzemelere erişimi kolaylaştırmak için çalışıyoruz.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-bold text-ui-fg-base mb-3 border-b pb-2">Neden depremtek.com?</h2>
          <p className="mb-4">
            depremtek.com bir pazaryeridir: acil durum malzemeleri, ilk yardım kitleri ve arama-kurtarma ekipmanları, ürün sayfasında adı yazan mağazalar tarafından satılır. Satıcının eklediği sertifika ve belgeler ürün sayfasında gösterilir; platform tarafından incelenenler “Doğrulanmış” rozetiyle işaretlenir.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
            <div className="border border-ui-border-base p-5 rounded-xl bg-ui-bg-subtle hover:shadow-md transition-shadow">
              <span className="text-2xl mb-2 block">🛡️</span>
              <h3 className="font-bold text-ui-fg-base text-sm mb-1">Şeffaf Bilgi</h3>
              <p className="text-xs text-ui-fg-muted">
                Her ürünün satıcısı, özellikleri ve satıcının eklediği belgeler ürün sayfasında açıkça gösterilir.
              </p>
            </div>
            <div className="border border-ui-border-base p-5 rounded-xl bg-ui-bg-subtle hover:shadow-md transition-shadow">
              <span className="text-2xl mb-2 block">📦</span>
              <h3 className="font-bold text-ui-fg-base text-sm mb-1">Farklı Mağazalar</h3>
              <p className="text-xs text-ui-fg-muted">
                İlk 72 saatlik ihtiyaçlar için farklı mağazaların çanta ve setlerini karşılaştırarak seçebilirsiniz.
              </p>
            </div>
            <div className="border border-ui-border-base p-5 rounded-xl bg-ui-bg-subtle hover:shadow-md transition-shadow">
              <span className="text-2xl mb-2 block">🤝</span>
              <h3 className="font-bold text-ui-fg-base text-sm mb-1">Sosyal Sorumluluk</h3>
              <p className="text-xs text-ui-fg-muted">
                Toplumu afetler konusunda bilgilendirmeyi, bilinç düzeyini ve dayanıklılığı artırmayı hedefliyoruz.
              </p>
            </div>
          </div>
        </section>

        <section>
          <h2 className="text-xl font-bold text-ui-fg-base mb-3 border-b pb-2">Girişimci Türk Ekosistemi</h2>
          <p className="mb-4">
            depremtek.com, <strong>Girişimci Türk</strong> ekosistemindeki <strong>Deprem Teknolojileri</strong> projesinin pazaryeridir ve <strong>DEV YAPIMCILIK YAYINCILIK SAN. TİC. LTD. ŞTİ.</strong> tarafından işletilmektedir.
          </p>
          <p className="mb-5">
            Deprem Teknolojileri; beklenen büyük İstanbul depreminden <strong>sıfır kayıpla çıkmak</strong> hedefiyle, depremin öncesinde, sırasında ve sonrasında kullanılan teknolojileri geliştirir. Mühendislerin ürettiği yerli ve yenilikçi çözümleri girişimcilerle buluşturarak ürüne dönüştürür. <strong>depremtek.com</strong>, afet hazırlık ürünlerini ve hizmetlerini sunan mağazaları sizinle buluşturan pazaryeridir.
          </p>

          {/* Ekosistem hiyerarşisi */}
          <div className="flex flex-wrap items-center gap-x-2 gap-y-2 text-sm bg-ui-bg-subtle border border-ui-border-base rounded-xl px-4 py-3 mb-5">
            <a href="https://girisimciturk.com" target="_blank" rel="noreferrer" className="font-bold text-ui-fg-base hover:text-brand-600">Girişimci Türk</a>
            <span className="text-ui-fg-muted">›</span>
            <a href="https://girisimciturk.com/ekyp/deprem-teknolojileri/" target="_blank" rel="noreferrer" className="font-bold text-ui-fg-base hover:text-brand-600">Deprem Teknolojileri</a>
            <span className="text-ui-fg-muted">›</span>
            <span className="font-bold text-brand-600">depremtek.com</span>
          </div>

          <p className="text-xs text-ui-fg-muted">
            depremtek.com, <strong>DEV YAPIMCILIK YAYINCILIK SAN. TİC. LTD. ŞTİ.</strong> tarafından işletilmektedir.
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
