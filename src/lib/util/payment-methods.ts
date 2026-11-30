import type { StorePaymentProvider } from "types/store"

// Mağazanın ödeme adımında gösterilen yöntemler. depremtek vitrini kartla
// ödemeyi iyzico (pazaryeri) üzerinden alır; PayTR artık sunulmaz. Hediye
// kartı, puan ve cüzdan sağlayıcıları ödeme adımında seçilmez.
export const SHOWN_PAYMENT_PROVIDERS: ReadonlySet<string> = new Set(["iyzico"])

/** gobit'in bölge için açtığı sağlayıcılardan ödeme adımında gösterilenler. */
export function shownPaymentMethods(ids: readonly string[] | null | undefined): StorePaymentProvider[] {
  return Array.from(new Set(ids ?? []))
    .filter((id) => SHOWN_PAYMENT_PROVIDERS.has(id))
    .map((id) => ({ id, is_enabled: true }))
}
