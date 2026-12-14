import { Metadata } from "next"
import { getLocale, getTranslations } from "next-intl/server"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import FaqAccordion, {
  type FaqItem,
} from "@modules/common/components/faq-accordion"
import CollapsibleSection from "@modules/common/components/collapsible-section"
import ResellerForm from "./reseller-form"

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("metadata")
  return {
    title: t("dealershipFormTitle"),
    description: t("dealershipFormDescription"),
  }
}

const STEPS = [
  {
    no: "1",
    title: "Başvurun",
    desc: "Aşağıdaki formu doldurun. Verdiğiniz hizmetleri ve çalışma bölgenizi birkaç dakikada iletin.",
  },
  {
    no: "2",
    title: "Onay & Bayilik",
    desc: "Ekibimiz başvurunuzu inceler; onaylandığında hizmet ortağımız olursunuz.",
  },
  {
    no: "3",
    title: "Talepler Size Gelsin",
    desc: "Uygun müşteri taleplerini biz buluruz ve size yönlendiririz; süreci birlikte yürütürüz.",
  },
  {
    no: "4",
    title: "Hizmeti Verin & Kazanın",
    desc: "Hizmeti siz sunarsınız; müşteri iyzico ile kartla öder, para emanette bekler; iş tamamlanıp iade süresi dolunca %8 + KDV komisyon düşülerek size aktarılır.",
  },
]

const BENEFITS = [
  {
    icon: "🤝",
    title: "Müşteriyi Biz Buluruz",
    desc: "Pazarlama ve talep toplama işini biz üstleniriz; siz uzmanlık ve hizmete odaklanırsınız.",
  },
  {
    icon: "📋",
    title: "Ortak Yürütme",
    desc: "Süreci sizinle ortak yürütürüz; keşiften teslime kadar altyapı ve koordinasyon desteği veririz.",
  },
  {
    icon: "📍",
    title: "Bölgesel Talep Akışı",
    desc: "Çalışma bölgenize ve uzmanlığınıza uygun hizmet taleplerini size düzenli olarak yönlendiririz.",
  },
  {
    icon: "🔒",
    title: "Güvenli Ödeme",
    desc: "Ürün satışlarında tahsilat iyzico altyapısıyla yapılır. Ürün satışlarında hak edişiniz, sipariş teslim edildikten sonra 14 günlük iade süresi dolunca ve açık iade yoksa ödenebilir olur; platform onayıyla iyzico üzerinden IBAN'ınıza en geç 5 iş günü içinde aktarılır.",
  },
  {
    icon: "📈",
    title: "Görünürlük",
    desc: "depremtek.com'daki mağazanız ve bayi listesiyle daha fazla müşteriye ve işe ulaşırsınız.",
  },
  {
    icon: "🛟",
    title: "Bayi Desteği",
    desc: "Başvurudan ilk işinize kadar her adımda ekibimiz yanınızda.",
  },
]

const FAQS: FaqItem[] = [
  {
    question: "'Bayimiz Ol' ile 'Firmamız Ol' arasındaki fark nedir?",
    answer:
      "Her iki başvuru da onaylandığında aynı türde bir mağaza olur ve aynı satıcı sözleşmelerini kabul eder; komisyon her ikisinde de tüm kategorilerde %8 + KDV'dir. Bayimiz Ol; ürünün yanında uygulama/montaj HİZMETİ de veren ve platform üzerinden gelen hizmet taleplerini karşılayan mağazalar içindir. Firmamız Ol ise kendi mağazasını açıp ağırlıklı olarak ÜRÜN satan, varsa hizmeti de kendi yürüten firmalar içindir. Hizmet veriyorsanız Bayimiz Ol doğru seçenektir.",
  },
  {
    question: "Bayi (hizmet ortağı) olmak için neye ihtiyacım var?",
    answer:
      "Vergi mükellefiyeti (şahıs ya da limited/anonim şirket), geçerli bir vergi numarası, verdiğiniz hizmet alanı ve iletişim bilgileriniz yeterli. Onay sürecinde gerekli evraklar tarafınıza ayrıca iletilir.",
  },
  {
    question: "Müşteriyi gerçekten siz mi buluyorsunuz?",
    answer:
      "Evet. Pazarlama ve talep toplama tarafını biz üstleniriz; uzmanlığınıza ve bölgenize uygun hizmet taleplerini size yönlendiririz. Siz hizmeti vermeye odaklanırsınız.",
  },
  {
    question: "Komisyon/kazanç nasıl işliyor?",
    answer:
      "Ürün satışlarında, KDV dahil ve indirim sonrası satış tutarı üzerinden (kargo hariç) %8 + KDV komisyon alınır; oran tüm kategorilerde aynıdır. Platform üzerinden gelen hizmet/uygulama işlerinde de tahsil edilen bedel üzerinden %8 + KDV uygulanır; platform dışında kendi kurduğunuz işlerden komisyon alınmaz. Başvuru, mağaza açılışı ve ürün listeleme ücretsizdir; abonelik, listeleme veya işlem bedeli yoktur. Ayrıca mevzuat gereği %1 e-ticaret stopajı (KDV hariç tutar üzerinden) kesilir.",
  },
  {
    question: "Ödemelerim ne zaman yapılır?",
    answer:
      "Ürün satışlarında hak edişiniz, sipariş teslim edildikten sonra 14 günlük iade süresi dolunca ve açık iade yoksa ödenebilir olur; platform onayıyla iyzico üzerinden IBAN'ınıza en geç 5 iş günü içinde aktarılır. Platform üzerinden gelen hizmet/uygulama işlerinde müşteri keşif, kapora ve bakiyeyi iyzico ile kartla öder ve tutar iyzico emanetinde bekler; montaj tamamlanıp 14 günlük iptal/iade süresi dolunca %8 + KDV komisyon ve %1 stopaj düşülerek iyzico üzerinden IBAN'ınıza aktarılır.",
  },
  {
    question: "Hangi sözleşmeleri kabul ederim?",
    answer:
      "Firmamız Ol ya da Bayimiz Ol ile onaylanan her mağaza aynı sözleşmeleri kabul eder: Satıcı Aracılık Sözleşmesi, EK-1 Komisyon, EK-2 Yasaklı Ürünler, EK-3 Hizmet Ortaklığı, Satıcı KVKK Aydınlatma Metni ve Veri Koruma Protokolü. Tüm metinler Sözleşmeler sayfasında yer alır.",
  },
  {
    question: "Başvurum ne kadar sürede sonuçlanır?",
    answer:
      "Başvurular genellikle birkaç iş günü içinde değerlendirilir. Sonuç, başvuruda belirttiğiniz telefon veya e-posta üzerinden iletilir.",
  },
]

export default async function SaticiOlPage() {
  const isTr = (await getLocale()) === "tr"

  if (!isTr) {
    return (
      <div className="content-container max-w-4xl py-16 px-4 sm:px-6 lg:px-8">
        <h1 className="text-3xl font-extrabold text-ui-fg-base tracking-tight mb-8">
          Become Our Service Partner
        </h1>
        <div className="prose prose-slate max-w-none text-ui-fg-subtle space-y-6">
          <p>
            Join depremtek.com as a service partner: you provide the service,
            we route matching requests to you. Applying and opening a store are
            free; an 8% + VAT commission applies to sales and to service jobs
            that come through the platform. To apply, please email us at
            bilgi@depremtek.com.
          </p>
          <div className="pt-8">
            <LocalizedClientLink
              href="/"
              className="text-brand-600 hover:underline font-semibold"
            >
              &larr; Return to Home Page
            </LocalizedClientLink>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="content-container max-w-6xl py-16 px-4 sm:px-6 lg:px-8">
      {/* Hero (sade) */}
      <div className="text-center max-w-3xl mx-auto mb-10">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-ui-fg-base tracking-tight">
          Türkiye Deprem Sektörü Bayi Ağımıza
          <span className="block mt-2 font-serif italic font-medium text-brand-600 text-3xl sm:text-4xl">
            Hoş Geldiniz
          </span>
        </h1>
        <p className="text-ui-fg-subtle text-sm sm:text-base leading-relaxed mt-4">
          Deprem ile ilgili hizmet veren işletmenizi tek tıkla ücretsiz
          kaydedin. Uygun müşteri taleplerini biz bulup size yönlendirelim.
        </p>
      </div>

      {/* Başvuru formu — en üstte */}
      <div id="basvuru" className="scroll-mt-24 mb-10">
        <div className="max-w-2xl mx-auto border border-ui-border-base rounded-2xl bg-ui-bg-subtle p-6 sm:p-8">
          <ResellerForm />
        </div>
      </div>

      {/* Bilgi bölümleri — açılır kartlar */}
      <div className="max-w-3xl mx-auto space-y-4 mb-12">
        <CollapsibleSection
          title="Nasıl Çalışır?"
          subtitle="4 adımda hizmet ortağımız olun"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {STEPS.map((s) => (
              <div
                key={s.no}
                className="relative border border-ui-border-base rounded-2xl bg-ui-bg-subtle p-6"
              >
                <span className="flex items-center justify-center w-10 h-10 rounded-full bg-brand-600 text-white font-extrabold text-lg mb-4">
                  {s.no}
                </span>
                <h3 className="font-bold text-ui-fg-base text-sm mb-1">
                  {s.title}
                </h3>
                <p className="text-xs text-ui-fg-muted leading-relaxed">
                  {s.desc}
                </p>
              </div>
            ))}
          </div>
        </CollapsibleSection>

        <CollapsibleSection
          title="Bayimiz Olursanız Ne Kazanırsınız?"
          subtitle="Avantajlarınız"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {BENEFITS.map((b) => (
              <div
                key={b.title}
                className="border border-ui-border-base rounded-2xl bg-ui-bg-subtle p-6 hover:shadow-md transition-shadow"
              >
                <span className="text-2xl">{b.icon}</span>
                <h3 className="font-bold text-ui-fg-base text-sm mt-3 mb-1">
                  {b.title}
                </h3>
                <p className="text-xs text-ui-fg-muted leading-relaxed">
                  {b.desc}
                </p>
              </div>
            ))}
          </div>
        </CollapsibleSection>

        <CollapsibleSection
          title="Sıkça Sorulan Sorular"
          subtitle="Hizmet ortaklığı (bayilik) süreci hakkında en çok merak edilenler"
        >
          <FaqAccordion items={FAQS} defaultOpen={null} />
        </CollapsibleSection>
      </div>

      <div className="pt-8 border-t">
        <LocalizedClientLink
          href="/"
          className="text-brand-600 hover:underline font-semibold"
        >
          &larr; Ana Sayfaya Dön
        </LocalizedClientLink>
      </div>
    </div>
  )
}
