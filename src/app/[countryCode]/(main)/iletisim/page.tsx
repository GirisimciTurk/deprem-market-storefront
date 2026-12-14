import { Metadata } from "next"
import { getLocale, getTranslations } from "next-intl/server"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import { SITE_CONTACT, whatsappUrl } from "@lib/config/contact"
import ContactForm from "./contact-form"

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("metadata")
  return {
    title: t("contactTitle"),
    description: t("contactDescription"),
  }
}

export default async function IletisimPage() {
  const isTr = (await getLocale()) === "tr"
  const callCenter = SITE_CONTACT.callCenter

  if (!isTr) {
    return (
      <div className="content-container max-w-4xl py-16 px-4 sm:px-6 lg:px-8">
        <h1 className="text-3xl font-extrabold text-ui-fg-base tracking-tight mb-8">
          Contact Us
        </h1>
        <div className="prose prose-slate max-w-none text-ui-fg-subtle space-y-6">
          <p>
            Please contact us via phone at {callCenter?.display} (weekdays 09:00–17:00) or email at bilgi@depremtek.com. We reply within 1 business day at the latest.
          </p>
          <p>
            Operated by <strong>DEV YAPIMCILIK YAYINCILIK SAN. TİC. LTD. ŞTİ.</strong>, Halkalı Merkez Mah. Fatih Cad. No:112/2 Küçükçekmece / İstanbul.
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
    <div className="content-container max-w-6xl py-16 px-4 sm:px-6 lg:px-8">
      <div className="text-center max-w-2xl mx-auto mb-12">
        <h1 className="text-3xl font-extrabold text-ui-fg-base tracking-tight mb-3">
          Bizimle İletişime Geçin
        </h1>
        <p className="text-ui-fg-subtle text-sm sm:text-base leading-relaxed">
          Sorularınız, önerileriniz veya kurumsal talepleriniz için aşağıdaki iletişim yollarından bize ulaşabilir ya da iletişim formunu doldurabilirsiniz.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Contact info cards */}
        <div className="lg:col-span-5 space-y-4">
          <div className="border border-ui-border-base p-6 rounded-xl bg-ui-bg-subtle shadow-sm">
            <div className="flex items-center gap-x-4 mb-4">
              <span className="text-2xl p-2 bg-brand-50 text-brand-650 rounded-lg">📞</span>
              <div>
                <h3 className="font-bold text-ui-fg-base text-sm">Müşteri Hizmetleri</h3>
                <p className="text-xs text-ui-fg-muted">Hafta içi 09:00 – 17:00</p>
              </div>
            </div>
            <a href={`tel:${callCenter?.tel ?? ""}`} className="text-ui-fg-base hover:text-brand-600 font-semibold block text-base">
              {callCenter?.display}
            </a>
          </div>

          <div className="border border-ui-border-base p-6 rounded-xl bg-ui-bg-subtle shadow-sm">
            <div className="flex items-center gap-x-4 mb-4">
              <span className="text-2xl p-2 bg-green-50 text-green-600 rounded-lg">💬</span>
              <div>
                <h3 className="font-bold text-ui-fg-base text-sm">Hızlı WhatsApp Destek</h3>
                <p className="text-xs text-ui-fg-muted">7/24 Mesaj Gönderebilirsiniz</p>
              </div>
            </div>
            <a
              href={whatsappUrl()}
              target="_blank"
              rel="noreferrer"
              className="text-ui-fg-base hover:text-green-600 font-semibold block text-base"
            >
              WhatsApp ile Bağlan &rarr;
            </a>
          </div>

          <div className="border border-ui-border-base p-6 rounded-xl bg-ui-bg-subtle shadow-sm">
            <div className="flex items-center gap-x-4 mb-4">
              <span className="text-2xl p-2 bg-blue-50 text-blue-600 rounded-lg">✉️</span>
              <div>
                <h3 className="font-bold text-ui-fg-base text-sm">E-Posta</h3>
                <p className="text-xs text-ui-fg-muted">En geç 1 iş günü içinde dönüş sağlanır</p>
              </div>
            </div>
            <a href="mailto:bilgi@depremtek.com" className="text-ui-fg-base hover:text-blue-600 font-semibold block text-base">
              bilgi@depremtek.com
            </a>
          </div>

          <div className="border border-ui-border-base p-6 rounded-xl bg-ui-bg-subtle shadow-sm">
            <div className="flex items-center gap-x-4 mb-3">
              <span className="text-2xl p-2 bg-brand-50 text-brand-600 rounded-lg">🏢</span>
              <div>
                <h3 className="font-bold text-ui-fg-base text-sm">Kurumsal Bilgiler</h3>
                <p className="text-xs text-ui-fg-muted">Resmi Unvan</p>
              </div>
            </div>
            <p className="text-xs text-ui-fg-subtle leading-relaxed">
              <strong>DEV YAPIMCILIK YAYINCILIK SAN. TİC. LTD. ŞTİ.</strong><br />
              Halkalı Merkez Mah. Fatih Cad. No:112/2 Küçükçekmece / İstanbul<br />
              MERSİS: 0293047563589179<br />
              Vergi: Halkalı V.D. 2930475635
            </p>
          </div>
        </div>

        {/* Contact Form Section */}
        <div className="lg:col-span-7 border border-ui-border-base p-6 sm:p-8 rounded-xl bg-ui-bg-subtle shadow-sm">
          <h2 className="text-xl font-bold text-ui-fg-base mb-6 border-b pb-3">İletişim Formu</h2>
          <ContactForm />
        </div>
      </div>

      <div className="pt-12 border-t mt-12">
        <LocalizedClientLink href="/" className="text-brand-600 hover:underline font-semibold">
          &larr; Ana Sayfaya Dön
        </LocalizedClientLink>
      </div>
    </div>
  )
}
