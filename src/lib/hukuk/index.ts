import { BELGELER } from "./belgeler.generated"

export type HukukBelgesi = { slug: string; baslik: string; surum: string; html: string }

/** Sitede yayınlanan hukuki metinler, gruplarıyla. Metinler content/hukuk/*.md'den gelir. */
export const HUKUK_GRUPLARI: { baslik: string; sluglar: string[] }[] = [
  {
    baslik: "Alışveriş",
    sluglar: [
      "on-bilgilendirme-formu",
      "mesafeli-satis-sozlesmesi",
      "teslimat-iptal-ve-iade",
      "ornek-cayma-formu",
    ],
  },
  {
    baslik: "Üyelik ve Gizlilik",
    sluglar: [
      "uyelik-sozlesmesi",
      "kvkk-aydinlatma-metni",
      "cerez-politikasi",
      "gizlilik-ve-guvenlik",
      "degerlendirme-yayin-ilkeleri",
    ],
  },
  {
    baslik: "Satıcılar (Firma ve Bayi)",
    sluglar: [
      "satici-aracilik-sozlesmesi",
      "ek-1-komisyon-ucret-ve-odeme",
      "ek-2-yasakli-ve-kisitli-urunler",
      "ek-3-hizmet-ortakligi",
      "satici-veri-koruma-protokolu",
      "satici-kvkk-aydinlatma-metni",
      "kesif-ve-uygulama-sozlesmesi",
    ],
  },
  {
    baslik: "Uzmanlar",
    sluglar: ["uzman-dizini-sozlesmesi", "uzman-kvkk-aydinlatma-metni"],
  },
  {
    baslik: "Pazarlamacılar",
    sluglar: ["pazarlamaci-sozlesmesi", "pazarlamaci-kvkk-aydinlatma-metni"],
  },
]

export function hukukBelgesi(slug: string): HukukBelgesi | null {
  const b = BELGELER[slug]
  return b ? { slug, ...b } : null
}

export function tumHukukSluglari(): string[] {
  return Object.keys(BELGELER)
}
