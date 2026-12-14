import { Metadata } from "next"
import { getLocale, getTranslations } from "next-intl/server"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import FaqAccordion, {
  type FaqItem,
} from "@modules/common/components/faq-accordion"

// 1) Alışveriş & Sipariş
const SHOPPING_FAQS: FaqItem[] = [
  {
    question:
      "Deprem çantasının içeriği ne sıklıkla güncellenmeli veya kontrol edilmelidir?",
    answer:
      "Deprem çantası içerisindeki gıda malzemeleri, ilk yardım malzemeleri ve suyun son tüketim tarihleri ile pillerin şarj durumları en geç 6 ayda bir kontrol edilmelidir. Bozulmaya yüz tutmuş veya kullanım ömrünü tamamlamış malzemeler yenilenmelidir.",
  },
  {
    question: "Kargom ne zaman kargolanır ve ne kadar sürede elime ulaşır?",
    answer:
      "Siparişler, ürünü satan mağaza tarafından hazırlanıp kargoya verilir; bazı mağazalar belirli illere kendi araçlarıyla teslim eder. Tahmini hazırlık ve teslim süresi ürün sayfasında satıcı tarafından belirtilir (yasal azami süre 30 gündür). Kargo veya teslimat ücreti, kampanya yoksa ödeme öncesinde sepette gösterilir. Siparişiniz kargoya verildiğinde takip bilgisi hesabınızdaki Siparişlerim sayfasında görünür.",
  },
  {
    question:
      "Toplu sipariş ve kurumlar için özel içerikli çanta temin edebilir miyim?",
    answer:
      "depremtek.com bir pazaryeridir ve ürün üretmez. Okullar, şirketler, fabrikalar ve sivil toplum kuruluşlarının özel logolu, adetli veya istenilen iç donanıma sahip deprem/ilk yardım çantası taleplerini bu ürünleri sunan mağazalara iletiriz. Toplu/kurumsal talepleriniz için İletişim sayfamızdan bize ulaşabilirsiniz.",
  },
  {
    question:
      "Ürünlerin kalitesi ve sertifikaları hakkında bilgi alabilir miyim?",
    answer:
      "depremtek.com bir pazaryeridir; ürünleri üretmez, test etmez veya sertifikalandırmaz. Ürünler, ürün sayfasında adı yazan mağaza tarafından satılır. Satıcının eklediği sertifika ve belgeler ürün sayfasında gösterilir; platform tarafından incelenenler “Doğrulanmış” rozetiyle işaretlenir. Garanti, ilgili ürünün üreticisi, ithalatçısı veya satıcısı tarafından sağlanır. Bir ürünün belgeleri hakkında ayrıntı almak için ürün sayfasındaki soru-cevap bölümünden satıcıya sorabilirsiniz.",
  },
  {
    question: "İptal, iade ve değişim süreçleri nasıl işlemektedir?",
    answer:
      "Kargoya verilmemiş siparişinizi ücretsiz iptal edebilirsiniz. Ürünü teslim aldığınız tarihten itibaren 14 gün içinde herhangi bir gerekçe göstermeden cayma hakkınızı kullanabilirsiniz; bildirimi Siparişlerim sayfasındaki iade talebiyle ya da bilgi@depremtek.com adresine veya mağazaya yazılı olarak yaparsınız. Ürünü bildirimden itibaren 14 gün içinde geri gönderirsiniz; satıcının belirttiği anlaşmalı kargo ile iade ücretsizdir. Bedel, cayma bildiriminin satıcıya ulaşmasından itibaren en geç 14 gün içinde ödemenin yapıldığı karta iade edilir. Olağan kullanım iadeye engel değildir; olağan kullanımı aşan değer kaybı talep edilebilir. Teslimattan sonra koruyucu ambalajı açılmış hijyen ürünleri ve kişiye özel hazırlanan ürünler gibi Mesafeli Sözleşmeler Yönetmeliği md. 15'teki istisnalarda cayma hakkı kullanılamaz. Ayıplı ürünlerde değişim, onarım, bedel iadesi veya indirim haklarınız saklıdır; bu durumda kargo masrafı satıcıya aittir.",
  },
  {
    question: "Hangi ödeme yöntemlerini destekliyorsunuz?",
    answer:
      "Ödemelerinizi kredi kartı veya banka kartıyla, iyzico güvenli ödeme altyapısı üzerinden yapabilirsiniz; kart bilgilerinizi iyzico'nun ödeme sayfasında girer, 3D Secure ile doğrularsınız. Kartınıza uygun taksit seçenekleri iyzico'nun ödeme sayfasında gösterilir; taksitli ödemede bir vade farkı varsa tutarı da orada görünür. Havale/EFT ve kapıda ödeme seçeneği yoktur.",
  },
]

// 2) Uzman (İnşaat Mühendisi) Olmak — PDF: Hizmet/Uzman Dizini, doğrulama, üyelik
const EXPERT_FAQS: FaqItem[] = [
  {
    question: "İnşaat mühendisi olarak platforma nasıl katılırım?",
    answer:
      "“Uzman Ol” sayfasındaki ön kayıt formunu doldurmanız yeterli. Uzmanlık alanlarınızı, hizmet bölgenizi ve iletişim bilgilerinizi belirtirsiniz. Bu, uzman dizinimize ilk adımdır; ücretsiz ve taahhütsüzdür.",
  },
  {
    question: "Profilim nasıl yayınlanır ve nasıl doğrulanır?",
    answer:
      "Profilinizdeki bilgiler sizin beyanınızdır. Yayınla dediğinizde kartınız otomatik olarak kontrol edilir (reklam, uygunsuz içerik, konu dışı kart gibi); uygun bulunan kart dizinde görünür, kontrol emin olamazsa ekibimizin incelemesine gider. Sistemde belge yükleme yoktur; diploma ve oda (İMO) kaydınızı bilgi@depremtek.com adresinden ekibimize ilettiğinizde elle incelenir; uygun bulunursa profilinize “Doğrulanmış” rozeti eklenir.",
  },
  {
    question: "Hangi uzmanlık alanları var, birden fazla seçebilir miyim?",
    answer:
      "Sabit bir listeden seçersiniz (serbest metin yok, filtreler bozulmasın diye): Bina Risk & Hasar Tespiti, Güçlendirme (Retrofit), Statik/Betonarme Proje, Zemin Etüdü & Geoteknik, Yapı Denetimi, Kentsel Dönüşüm Danışmanlığı ve Deprem Performans Analizi. Birden fazla alan seçebilirsiniz.",
  },
  {
    question: "Hizmet bölgemi nasıl belirlerim?",
    answer:
      "Hizmet bölgenizi siz seçersiniz, biz dayatmayız. Ana konum (büro/oturduğunuz il + ilçe) zorunludur; dilerseniz en fazla 3 ek il/ilçe ekleyebilirsiniz. Bu sınır her uzman için aynıdır.",
  },
  {
    question: "Uzman olmak ücretli mi, komisyon var mı?",
    answer:
      "Uzman dizininde yer almak ve profil açmak ücretsizdir; üyelik paketi yoktur. Platform üzerinden ulaşan müşterilerle yaptığınız işlerden de komisyon alınmaz. Platform sizinle müşteri arasındaki sözleşmenin tarafı değildir ve ödemeye aracılık etmez.",
  },
  {
    question: "Müşteriyle iletişim nasıl olacak, telefonum herkese mi açık?",
    answer:
      "Vatandaş sizi il/ilçe ve uzmanlık filtreleriyle bulur ve belirttiğiniz kanaldan (telefon, WhatsApp, e-posta) ulaşır. İsterseniz iletişim bilgilerinizi gizleyip yalnız “Talep Bırak” formuyla talep alabilirsiniz; talepler panelinize ve e-postanıza düşer.",
  },
]

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("metadata")
  return {
    title: t("faqTitle"),
    description: t("faqDescription"),
  }
}

function FaqSection({
  title,
  description,
  items,
  cta,
}: {
  title: string
  description: string
  items: FaqItem[]
  cta?: { href: string; label: string }
}) {
  return (
    <section className="mb-12">
      <div className="mb-5">
        <h2 className="text-xl sm:text-2xl font-extrabold text-ui-fg-base tracking-tight">
          {title}
        </h2>
        <p className="text-ui-fg-muted text-sm mt-1">{description}</p>
      </div>
      <div className="space-y-4">
        <FaqAccordion items={items} />
      </div>
      {cta && (
        <div className="mt-5">
          <LocalizedClientLink
            href={cta.href}
            className="inline-flex items-center gap-1 bg-brand-600 hover:bg-brand-700 text-white font-bold py-2.5 px-6 rounded-lg text-sm transition-colors shadow-sm"
          >
            {cta.label} →
          </LocalizedClientLink>
        </div>
      )}
    </section>
  )
}

export default async function SikcaSorulanSorularPage() {
  const isTr = (await getLocale()) === "tr"

  if (!isTr) {
    return (
      <div className="content-container max-w-4xl py-16 px-4 sm:px-6 lg:px-8">
        <h1 className="text-3xl font-extrabold text-ui-fg-base tracking-tight mb-8">
          Frequently Asked Questions
        </h1>
        <div className="prose prose-slate max-w-none text-ui-fg-subtle space-y-6">
          <p>
            Please check our FAQ in Turkish for detailed questions or contact us
            directly at bilgi@depremtek.com.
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
      <div className="text-center max-w-2xl mx-auto mb-12">
        <span className="text-brand-650 text-xs font-semibold tracking-wider uppercase bg-brand-50 px-3 py-1 rounded-full border border-brand-100">
          Destek Merkezi
        </span>
        <h1 className="text-3xl font-extrabold text-ui-fg-base tracking-tight mt-3 mb-2">
          Sıkça Sorulan Sorular
        </h1>
        <p className="text-ui-fg-subtle text-sm sm:text-base leading-relaxed">
          Alışveriş, uzman (mühendis) olma ve uygulayıcı (yüklenici) olma
          süreçleri hakkında en çok merak edilenler. Size uygun başlığı inceleyin.
        </p>
      </div>

      {/* Hızlı geçiş sekmeleri */}
      <div className="flex flex-wrap justify-center gap-2 mb-10">
        <a href="#alisveris" className="text-sm font-semibold px-4 py-1.5 rounded-full border border-ui-border-base hover:border-brand-400 hover:text-brand-600 transition-colors">
          Alışveriş & Sipariş
        </a>
        <a href="#uzman" className="text-sm font-semibold px-4 py-1.5 rounded-full border border-ui-border-base hover:border-brand-400 hover:text-brand-600 transition-colors">
          Uzman (Mühendis) Olmak
        </a>
      </div>

      <div id="alisveris" className="scroll-mt-24">
        <FaqSection
          title="Alışveriş & Sipariş"
          description="Ürünlerimiz, kargo, iade ve ödeme ile ilgili sorular."
          items={SHOPPING_FAQS}
        />
      </div>

      <div id="uzman" className="scroll-mt-24">
        <FaqSection
          title="Uzman (Mühendis) Olmak"
          description="Uzman dizinine katılım, profil kontrolü, “Doğrulanmış” rozeti ve üyelik süreci."
          items={EXPERT_FAQS}
          cta={{ href: "/uzman-ol", label: "Uzman Ön Kaydı Yap" }}
        />
      </div>

      <div className="mt-4 p-6 bg-ui-bg-subtle border border-ui-border-base rounded-xl text-center">
        <h3 className="font-bold text-ui-fg-base text-base mb-1">
          Aradığınız cevabı bulamadınız mı?
        </h3>
        <p className="text-sm text-ui-fg-muted mb-4">
          Destek ekibimiz size yardımcı olmak için her zaman hazır.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-4">
          <LocalizedClientLink
            href="/iletisim"
            className="bg-brand-600 hover:bg-brand-700 text-white font-bold py-2.5 px-6 rounded-lg text-sm transition-colors shadow-sm"
          >
            Bize Yazın
          </LocalizedClientLink>
          <a
            href="https://api.whatsapp.com/send?phone=905446943278"
            target="_blank"
            rel="noreferrer"
            className="bg-green-600 hover:bg-green-700 text-white font-bold py-2.5 px-6 rounded-lg text-sm transition-colors shadow-sm"
          >
            WhatsApp Destek
          </a>
        </div>
      </div>

      <div className="pt-8 border-t mt-12">
        <LocalizedClientLink href="/" className="text-brand-600 hover:underline font-semibold">
          &larr; Ana Sayfaya Dön
        </LocalizedClientLink>
      </div>
    </div>
  )
}
