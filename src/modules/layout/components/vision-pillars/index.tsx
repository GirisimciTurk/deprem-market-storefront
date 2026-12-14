import LocalizedClientLink from "@modules/common/components/localized-client-link"
import { BookOpen, ShoppingBag, ShieldCheck, Users, HardHat, Store } from "lucide-react"

/**
 * Ana sayfa vizyon şeridi — PDF s.1/s.2: üç sütun (Bilgilen · Hazırlan · Koru)
 * = Bilgi · Ürün · Hizmet. Halkı içerik, ürün ve doğrulanmış uzmanlarla buluşturan
 * üç taraflı ekosistemi kapıda gösterir. Server component (statik TR içerik).
 */
const PILLARS = [
  {
    icon: BookOpen,
    eyebrow: "Bilgilen",
    title: "Bilgi & Hazırlık",
    desc: "Deprem öncesi/sonrası ne yapmalı? Doğru bilgi, rehberler ve kişisel hazırlık asistanı.",
    href: "/blog",
    cta: "Bilgi Merkezi",
  },
  {
    icon: ShoppingBag,
    eyebrow: "Hazırlan",
    title: "Mağaza",
    desc: "Deprem çantası, ilk yardım, güçlendirme ve hayatta kalma ürünleri — tek noktadan.",
    href: "/store",
    cta: "Ürünlere Göz At",
  },
  {
    icon: ShieldCheck,
    eyebrow: "Koru",
    title: "Uzman Dizini",
    desc: "Bina risk tespiti, güçlendirme ve daha fazlası için inşaat mühendisleri; doğrulanan profiller rozetle işaretlenir.",
    href: "/uzmanlar",
    cta: "Uzman Bul",
  },
]

// Üç taraflı ekosistem (PDF s.3): halk · inşaat mühendisi/uygulayıcı · bayi.
const AUDIENCES = [
  {
    icon: Users,
    title: "Halk",
    desc: "Bilgi · ürün · uzman dizini",
    href: "/uzmanlar",
    cta: "Keşfet",
  },
  {
    icon: HardHat,
    title: "Mühendis & Uygulayıcı",
    desc: "Ücretsiz profil, dijital vitrin, “Doğrulanmış” rozeti",
    href: "/uzman-ol",
    cta: "Dizine Katıl",
  },
  {
    icon: Store,
    title: "Bayiler",
    desc: "Hizmet ver, müşteriyi biz bulalım; uygun talepleri sana yönlendirelim",
    href: "/satici-ol",
    cta: "Bayi Ol",
  },
]

export default function VisionPillars() {
  return (
    <section className="content-container py-8 sm:py-10">
      <div className="text-center max-w-2xl mx-auto mb-6">
        <span className="text-brand-650 text-xs font-semibold tracking-wider uppercase">
          depremtek.com
        </span>
        <h2 className="text-xl sm:text-2xl font-extrabold text-ui-fg-base tracking-tight mt-1">
          Bilgilen · Hazırlan · Koru
        </h2>
        <p className="text-ui-fg-muted text-sm mt-1">
          Halkı; doğru bilgi, mağazaların afet hazırlık ürünleri ve inşaat
          mühendisleriyle buluşturan ekosistem.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {PILLARS.map((p) => {
          const Icon = p.icon
          return (
            <LocalizedClientLink
              key={p.eyebrow}
              href={p.href}
              className="group flex flex-col rounded-2xl border border-ui-border-base bg-ui-bg-subtle p-5 hover:shadow-md hover:-translate-y-0.5 transition-all duration-200"
            >
              <span className="flex items-center justify-center w-11 h-11 rounded-full bg-brand-600 text-white mb-3">
                <Icon className="w-5 h-5" />
              </span>
              <span className="text-brand-650 text-[0.7rem] font-bold tracking-wider uppercase">
                {p.eyebrow}
              </span>
              <h3 className="font-bold text-ui-fg-base text-base mt-0.5 mb-1">
                {p.title}
              </h3>
              <p className="text-xs text-ui-fg-muted leading-relaxed flex-1">
                {p.desc}
              </p>
              <span className="mt-3 text-sm font-semibold text-brand-600 group-hover:text-brand-700">
                {p.cta} →
              </span>
            </LocalizedClientLink>
          )
        })}
      </div>

      {/* Üç taraflı ekosistem: halk · mühendis/uygulayıcı · bayi */}
      <div className="mt-8 rounded-2xl border border-ui-border-base bg-ui-bg-base p-5">
        <p className="text-center text-xs font-semibold tracking-wider uppercase text-ui-fg-muted mb-4">
          Üç taraflı ekosistem — herkes için bir kazanç
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {AUDIENCES.map((a) => {
            const Icon = a.icon
            return (
              <LocalizedClientLink
                key={a.title}
                href={a.href}
                className="group flex items-center gap-3 rounded-xl border border-ui-border-base bg-ui-bg-subtle px-4 py-3 hover:border-brand-400 transition-colors"
              >
                <span className="flex items-center justify-center w-9 h-9 rounded-full bg-brand-50 text-brand-600 shrink-0">
                  <Icon className="w-4 h-4" />
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-bold text-ui-fg-base group-hover:text-brand-700 transition-colors">
                    {a.title}
                  </span>
                  <span className="block text-[0.7rem] text-ui-fg-muted leading-snug">
                    {a.desc}
                  </span>
                </span>
              </LocalizedClientLink>
            )
          })}
        </div>
      </div>
    </section>
  )
}
