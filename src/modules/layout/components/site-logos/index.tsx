import Image from "next/image"
import type { CSSProperties, ReactNode } from "react"

import s from "./SiteLogos.module.css"

/**
 * "Daha fazla hizmet, ürün ve iş fırsatları" şeridi: grubun diğer sitelerinin logoları, kendiliğinden kayar.
 * girisimcifest.com ana sayfasındaki şeridin (gFestyeni/src/components/sections/SiteLogos.tsx) aynısı; logolar
 * oradan alındı (public/images/ekosistem: middleware images/ dışındaki yolları /tr/ önekine yönlendiriyor; 240 px yükseklik). Üzerine gelince durur, her logo kendi sitesini yeni sekmede açar.
 * Sitenin kendisi `self` ile listeden çıkarılır; bu sitelerde Girişimci Fest de listede. Verimx7 2026-12-05'te kullanıcının isteğiyle eklendi.
 * Listede değişiklik yapılırsa aynı bileşenin kopyaları da güncellenmeli: verimde7x, havartek/site,
 * smart-home, depremtek-market/deprem-market-storefront ve gFestyeni.
 * 2026-12-05 eklendi.
 */
export type SiteId =
  | "girisimcifest"
  | "girisimciturk"
  | "girisimciturk-tv"
  | "devyap"
  | "avristan"
  | "turkbirdev"
  | "akademi"
  | "kayikoop"
  | "depremtek"
  | "akillikonut"
  | "goktek"
  | "ekyp"
  | "ortakbazar"
  | "verimx7"
type Lang = "tr" | "en"
type NoteKey = "agency" | "cafe"
type Site = {
  id: SiteId
  name: string
  href: string
  logo: ReactNode | "avristan"
  nameInLogo?: boolean
  note?: NoteKey
}

const TEXT = {
  tr: {
    title: "Daha fazla hizmet, ürün ve iş fırsatları",
    newTab: "(yeni sekmede açılır)",
    notes: { agency: "Reklam Ajansı", cafe: "Market Kafe" },
    avristanSub: "Devletler Birliği",
  },
  en: {
    title: "More services, products and business opportunities",
    newTab: "(opens in a new tab)",
    notes: { agency: "Advertising agency", cafe: "Market café" },
    avristanSub: "Union of States",
  },
} satisfies Record<
  Lang,
  {
    title: string
    newTab: string
    notes: Record<NoteKey, string>
    avristanSub: string
  }
>

const img = (file: string, w: number, h: number, big = false) => (
  <Image
    src={`/images/ekosistem/${file}`}
    alt=""
    width={w}
    height={h}
    unoptimized
    loading="lazy"
    className={big ? `${s.img} ${s.imgBig}` : s.img}
  />
)

const SITES: Site[] = [
  // Girişimci Fest'in resim logosu yok: sitesindeki gibi yazı ("FEST" kırmızı). Büyük harfle yazıldı: İngilizce sayfada CSS uppercase "İ"yi "I" yapardı
  {
    id: "girisimcifest",
    name: "Girişimci Fest",
    href: "https://girisimcifest.com",
    logo: (
      <span className={s.fest}>
        GİRİŞİMCİ<b>FEST</b>
      </span>
    ),
    nameInLogo: true,
  },
  {
    id: "girisimciturk",
    name: "Girişimci Türk",
    href: "https://girisimciturk.com",
    logo: img("girisimciturk.webp", 168, 240),
    nameInLogo: true,
  },
  {
    id: "girisimciturk-tv",
    name: "GirişimciTürk TV",
    href: "https://girisimciturk.tv",
    logo: img("girisimciturk-tv-hd.webp", 263, 240),
    nameInLogo: true,
  },
  {
    id: "devyap",
    name: "DevYap",
    href: "https://devyap.net",
    logo: img("devyap.webp", 240, 240),
    note: "agency",
  },
  {
    id: "avristan",
    name: "Avristan Devletler Birliği",
    href: "https://avristan.org",
    logo: "avristan",
    nameInLogo: true,
  },
  // TürkBirDev amblemi beyaz kenar boşluklu: 96 yerine 112 px (gFest'teki gibi)
  {
    id: "turkbirdev",
    name: "TürkBirDev",
    href: "https://turkbirdev.org",
    logo: img("turkbirdev-amblem.webp", 200, 240, true),
    nameInLogo: true,
  },
  {
    id: "akademi",
    name: "Uluslararası Girişimcilik Akademisi",
    href: "https://girisimcia.com",
    logo: img("akademi-kartal.webp", 280, 240),
  },
  {
    id: "kayikoop",
    name: "Kayı Koop",
    href: "https://kayikoop.com",
    logo: img("kayikoop.webp", 240, 240),
    note: "cafe",
  },
  // depremtek.market 2026-12-02'de depremtek.com'a taşındı (eski adres oraya yönleniyor)
  {
    id: "depremtek",
    name: "depremtek.com",
    href: "https://depremtek.com",
    logo: img("depremtek-market.webp", 800, 240),
    nameInLogo: true,
  },
  {
    id: "akillikonut",
    name: "Akıllı Konut",
    href: "https://akillikonut.com",
    logo: img("akilli-konut.webp", 310, 240),
  },
  {
    id: "goktek",
    name: "GökTek",
    href: "https://goktek.com",
    logo: img("goktek-logo-2.webp", 373, 240),
    nameInLogo: true,
  },
  // Verimx7: kurumsal verimetri. Sitesindeki kum saati logosu (verimde7x/public/logo-mark.png), kırpılıp 240 px; ad logonun içinde
  {
    id: "verimx7",
    name: "Verimx7",
    href: "https://verimx7.com",
    logo: img("verimx7.webp", 162, 240),
    nameInLogo: true,
  },
  {
    id: "ekyp",
    name: "EKYP",
    href: "https://ekyp.tr",
    logo: img("ekyp-icon.webp", 240, 240),
  },
  {
    id: "ortakbazar",
    name: "OrtakBazar",
    href: "https://avristan.net",
    logo: img("ortak-bazar.webp", 370, 240),
  },
]

type L = (typeof TEXT)[Lang]

function Tile({
  site,
  l,
  hidden = false,
}: {
  site: Site
  l: L
  hidden?: boolean
}) {
  const note = site.note && l.notes[site.note]
  return (
    <li aria-hidden={hidden || undefined}>
      <a
        href={site.href}
        target="_blank"
        rel="noopener"
        tabIndex={hidden ? -1 : undefined}
        title={site.name}
        aria-label={
          hidden
            ? undefined
            : `${site.name}${note ? `, ${note}` : ""} ${l.newTab}`
        }
        className={s.tile}
      >
        <span className={s.logo}>
          {site.logo === "avristan" ? (
            <span className={s.avristan}>
              AVRİSTAN<span>{l.avristanSub}</span>
            </span>
          ) : (
            site.logo
          )}
        </span>
        {!site.nameInLogo && (
          <span className={s.caption}>
            <span className={s.name}>{site.name}</span>
            {note && <span className={s.note}>{note}</span>}
          </span>
        )}
      </a>
    </li>
  )
}

/**
 * self: bu sitenin kimliği, listede gösterilmez. lang: başlık ve ekran okuyucu metinlerinin dili.
 * style: renkler ve genişlik CSS değişkenleriyle siteye uydurulur (--eko-accent, --eko-ink, --eko-muted, --eko-line,
 * --eko-wrap, --eko-pad, --eko-font-heading, --eko-top, --eko-bottom); verilmezse gFest'teki değerler.
 */
export function SiteLogos({
  self,
  lang = "tr",
  className,
  style,
}: {
  self?: SiteId
  lang?: Lang
  className?: string
  style?: CSSProperties
}) {
  const l = TEXT[lang]
  const sites = SITES.filter((x) => x.id !== self)
  // Şeridin her yarısı listenin tamamını taşır (ekrandan geniş); şerit tam yarı kayınca döngü fark edilmeden başa döner
  return (
    <section
      className={className ? `${s.section} ${className}` : s.section}
      style={style}
      lang={lang}
      aria-labelledby="ekosistem"
    >
      <div className={s.wrap}>
        <h2 id="ekosistem" className={s.title}>
          {l.title}
        </h2>
      </div>
      <div className={s.belt}>
        <div className={s.track}>
          <ul className={s.row}>
            {sites.map((x) => (
              <Tile key={x.id} site={x} l={l} />
            ))}
          </ul>
          <ul className={s.row} aria-hidden>
            {sites.map((x) => (
              <Tile key={x.id} site={x} l={l} hidden />
            ))}
          </ul>
        </div>
      </div>
      {/* Azaltılmış hareket seçiliyse aynı logolar sabit durur */}
      <ul className={s.still}>
        {sites.map((x) => (
          <Tile key={x.id} site={x} l={l} />
        ))}
      </ul>
    </section>
  )
}
