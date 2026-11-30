"use server"

import { StorePaymentProvider } from "types/store"
import { gobitData } from "@lib/gobit/client"
import { shownPaymentMethods } from "@lib/util/payment-methods"

export const listCartPaymentMethods = async (regionId: string) => {
  return gobitData<string[]>(`/store/v1/payment-providers`, { query: { region_id: regionId }, cache: "no-store" })
    .then((ids): StorePaymentProvider[] => shownPaymentMethods(ids))
    .catch(() => null)
}
