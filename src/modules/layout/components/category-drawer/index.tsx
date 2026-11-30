"use client"

import { Fragment, useState } from "react"
import { Dialog, DialogPanel, DialogTitle, Transition, TransitionChild } from "@headlessui/react"
import { ArrowUpRight, Handshake, Menu, Store, X } from "lucide-react"
import { StoreRegion } from "types/store"
import { useTranslations } from "next-intl"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import useToggleState from "@lib/hooks/use-toggle-state"
import CountrySelect from "../country-select"
import LocaleSwitcher from "../locale-switcher"

// İkincil gezinme — eski üst menü/yan menüyle aynı kategorizasyon (navMenu.<key>).
// Kategoriler BİLEREK yok: zaten ana sayfada (mağaza filtreleri) listeleniyor.
type NavItem = { key: string; href: string; highlight?: boolean }
const MENU_GROUPS: { titleKey: string; items: NavItem[] }[] = [
  {
    titleKey: "shop",
    items: [
      { key: "shopAll", href: "/store" },
      { key: "categories", href: "/kategoriler" },
      { key: "houseStore", href: "/satici" },
    ],
  },
  {
    titleKey: "info",
    items: [
      { key: "educationCenter", href: "/bilgi-merkezi" },
      { key: "blog", href: "/blog" },
      { key: "assistant", href: "/hazirlik-asistani" },
    ],
  },
  {
    titleKey: "experts",
    items: [
      { key: "findEngineer", href: "/uzmanlar" },
      { key: "expertSignIn", href: "/uzman/giris" },
      { key: "carbonFiber", href: "/hizmetler/karbon-fiber" },
    ],
  },
  {
    titleKey: "join",
    items: [
      { key: "becomeExpert", href: "/uzman-ol", highlight: true },
      { key: "becomeDealer", href: "/satici-ol", highlight: true },
    ],
  },
]
// Satıcı paneli ayrı bir uygulama (satici.depremtek.market); yerelde
// NEXT_PUBLIC_VENDOR_URL ile değiştirilir.
export const VENDOR_PANEL_URL =
  process.env.NEXT_PUBLIC_VENDOR_URL || "https://satici.depremtek.market"

const SINGLE_LINKS: NavItem[] = [
  { key: "trackOrder", href: "/siparis-takip" },
  { key: "faq", href: "/sikca-sorulan-sorular" },
  { key: "contact", href: "/iletisim" },
]

/**
 * CategoryDrawer — sağdan açılan tek menü şeridi (☰). İkincil gezinme
 * (Mağaza/Bilgi/Uzman/Katıl + yardım linkleri) + dil/ülke. Kategoriler ana
 * sayfada listelendiği için burada gösterilmez. `regions` Nav'da çekilip geçilir.
 */
export default function CategoryDrawer({
  regions,
}: {
  regions: StoreRegion[] | null
}) {
  const t = useTranslations("drawer")
  const tNav = useTranslations("navMenu")
  const tSide = useTranslations("sideMenu")
  const countryToggleState = useToggleState()

  const [open, setOpen] = useState(false)
  const close = () => setOpen(false)

  return (
    <>
      {/* Tetikleyici (☰) — üst barın en sağında */}
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={t("open")}
        aria-haspopup="dialog"
        aria-expanded={open}
        className="flex items-center gap-x-1.5 p-2 text-slate-700 hover:text-slate-900 transition-colors"
        data-testid="category-drawer-button"
      >
        <Menu className="w-6 h-6" />
        <span className="hidden small:inline text-sm font-semibold uppercase tracking-wide">
          {tSide("menu")}
        </span>
      </button>

      <Transition show={open} as={Fragment}>
        <Dialog onClose={setOpen} className="relative z-[70]">
          {/* Arka plan karartma */}
          <TransitionChild
            as={Fragment}
            enter="ease-out duration-300"
            enterFrom="opacity-0"
            enterTo="opacity-100"
            leave="ease-in duration-200"
            leaveFrom="opacity-100"
            leaveTo="opacity-0"
          >
            <div className="fixed inset-0 bg-black/40 backdrop-blur-sm" aria-hidden="true" />
          </TransitionChild>

          {/* Sağ panel */}
          <div className="fixed inset-0 overflow-hidden">
            <div className="absolute inset-y-0 right-0 flex max-w-full">
              <TransitionChild
                as={Fragment}
                enter="transform transition ease-out duration-300"
                enterFrom="translate-x-full"
                enterTo="translate-x-0"
                leave="transform transition ease-in duration-200"
                leaveFrom="translate-x-0"
                leaveTo="translate-x-full"
              >
                <DialogPanel
                  className="flex h-full w-screen max-w-sm flex-col bg-white shadow-2xl"
                  data-testid="category-drawer-panel"
                >
                  {/* Başlık */}
                  <div className="flex items-center justify-between bg-gradient-to-br from-brand-700 to-brand-900 px-5 py-4 text-white">
                    <DialogTitle className="text-base font-bold">{tSide("menu")}</DialogTitle>
                    <button
                      onClick={close}
                      aria-label={t("close")}
                      className="rounded-full p-1.5 transition-colors hover:bg-white/15"
                    >
                      <X className="h-5 w-5" />
                    </button>
                  </div>

                  {/* İçerik (kaydırılabilir) */}
                  <div className="flex-1 overflow-y-auto overscroll-contain">
                    <div className="flex flex-col gap-6 px-5 py-4">
                      {/* Satıcı girişi: mağaza sahipleri paneline buradan geçer. */}
                      <a
                        href={VENDOR_PANEL_URL}
                        onClick={close}
                        className="group flex items-center gap-4 rounded-2xl border border-brand-100 bg-gradient-to-br from-brand-50 to-white p-4 shadow-sm transition-all hover:border-brand-300 hover:shadow-md"
                        data-testid="drawer-vendor-signin-link"
                      >
                        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-brand-600 text-white shadow-sm transition-colors group-hover:bg-brand-700">
                          <Store className="h-6 w-6" aria-hidden="true" />
                        </span>
                        <span className="flex min-w-0 flex-1 flex-col">
                          <span className="text-sm font-bold text-slate-900">{tNav("vendorSignIn")}</span>
                          <span className="text-xs text-slate-500">{tNav("vendorSignInDesc")}</span>
                        </span>
                        <ArrowUpRight
                          className="h-5 w-5 shrink-0 text-brand-600 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                          aria-hidden="true"
                        />
                      </a>

                      {/* Pazarlamacı girişi: sahadaki pazarlamacının portalı (vitrinin içinde). */}
                      <LocalizedClientLink
                        href="/pazarlamaci/giris"
                        onClick={close}
                        className="group -mt-3 flex items-center gap-4 rounded-2xl border border-amber-100 bg-gradient-to-br from-amber-50 to-white p-4 shadow-sm transition-all hover:border-amber-300 hover:shadow-md"
                        data-testid="drawer-marketer-signin-link"
                      >
                        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-amber-500 text-white shadow-sm transition-colors group-hover:bg-amber-600">
                          <Handshake className="h-6 w-6" aria-hidden="true" />
                        </span>
                        <span className="flex min-w-0 flex-1 flex-col">
                          <span className="text-sm font-bold text-slate-900">{tNav("marketerSignIn")}</span>
                          <span className="text-xs text-slate-500">{tNav("marketerSignInDesc")}</span>
                        </span>
                        <ArrowUpRight
                          className="h-5 w-5 shrink-0 text-amber-600 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                          aria-hidden="true"
                        />
                      </LocalizedClientLink>

                      {MENU_GROUPS.map((group) => (
                        <div key={group.titleKey} className="flex flex-col gap-1.5">
                          <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-400">
                            {tNav(group.titleKey)}
                          </span>
                          <ul className="flex flex-col">
                            {group.items.map(({ key, href, highlight }) => (
                              <li key={key}>
                                <LocalizedClientLink
                                  href={href}
                                  onClick={close}
                                  className={
                                    "block py-1.5 text-sm transition-colors " +
                                    (highlight
                                      ? "font-semibold text-brand-700 hover:text-brand-800"
                                      : "text-slate-700 hover:text-brand-700")
                                  }
                                  data-testid={`drawer-${key}-link`}
                                >
                                  {tNav(key)}
                                </LocalizedClientLink>
                              </li>
                            ))}
                          </ul>
                        </div>
                      ))}

                      <ul className="flex flex-col border-t border-ui-border-base pt-3">
                        {SINGLE_LINKS.map(({ key, href }) => (
                          <li key={key}>
                            <LocalizedClientLink
                              href={href}
                              onClick={close}
                              className="block py-1.5 text-sm text-slate-500 transition-colors hover:text-brand-700"
                              data-testid={`drawer-${key}-link`}
                            >
                              {tNav(key)}
                            </LocalizedClientLink>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  {/* Alt: dil + ülke + telif */}
                  <div className="flex flex-col gap-3 border-t border-ui-border-base bg-slate-50 px-5 py-4">
                    <LocaleSwitcher />
                    <div
                      className="flex items-center justify-between text-slate-600"
                      onClick={countryToggleState.toggle}
                    >
                      {regions && (
                        <CountrySelect toggleState={countryToggleState} regions={regions} />
                      )}
                    </div>
                    <p className="text-[11px] text-slate-400">
                      {tSide("copyright", { year: new Date().getFullYear() })}
                    </p>
                  </div>
                </DialogPanel>
              </TransitionChild>
            </div>
          </div>
        </Dialog>
      </Transition>
    </>
  )
}
