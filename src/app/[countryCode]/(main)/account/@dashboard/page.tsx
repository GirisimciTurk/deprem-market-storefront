import { Metadata } from "next"
import { getTranslations } from "next-intl/server"

import Overview from "@modules/account/components/overview"
import MarketerReferralCard from "@modules/account/components/marketer-referral"
import { notFound } from "next/navigation"
import { retrieveCustomer } from "@lib/data/customer"
import { listOrders } from "@lib/data/orders"
import { retrieveMarketerReferral } from "@lib/data/marketer-referral"

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("metadata")
  return {
    title: t("accountTitle"),
    description: t("accountDescription"),
  }
}

export default async function OverviewTemplate() {
  const customer = await retrieveCustomer().catch(() => null)
  const [orders, referral] = await Promise.all([
    listOrders().catch(() => null),
    retrieveMarketerReferral().catch(() => null),
  ])

  if (!customer) {
    notFound()
  }

  return (
    <div className="space-y-8">
      <Overview customer={customer} orders={orders || null} />
      <MarketerReferralCard initial={referral} />
    </div>
  )
}
