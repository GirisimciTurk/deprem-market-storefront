"use client"
import { CircleCheck } from "lucide-react"
import { setAddresses } from "@lib/data/cart"
import useToggleState from "@lib/hooks/use-toggle-state"
import compareAddresses from "@lib/util/compare-addresses"
import { addressPlace } from "@lib/util/checkout"
import { formatTrPhone } from "@lib/util/phone"
import { invoiceSummaryLines, isLegacyTaxLine, readInvoiceInfo } from "@lib/util/tax-id"
import { StoreCart, StoreCustomer } from "types/store"
import Divider from "@modules/common/components/divider"
import { Heading, Text } from "@modules/common/components/ui"
import Spinner from "@modules/common/icons/spinner"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { useActionState } from "react"
import BillingAddress from "../billing_address"
import ErrorMessage from "../error-message"
import InvoiceFields from "../invoice-fields"
import ShippingAddress from "../shipping-address"
import { SubmitButton } from "../submit-button"

const Addresses = ({
  cart,
  customer,
}: {
  cart: StoreCart | null
  customer: StoreCustomer | null
}) => {
  const searchParams = useSearchParams()
  const router = useRouter()
  const pathname = usePathname()

  const isOpen = searchParams.get("step") === "address"

  const { state: sameAsBilling, toggle: toggleSameAsBilling } = useToggleState(
    cart?.shipping_address && cart?.billing_address
      ? compareAddresses(cart?.shipping_address, cart?.billing_address)
      : true
  )

  const handleEdit = () => {
    router.push(pathname + "?step=address")
  }

  const [message, formAction] = useActionState(setAddresses, null)

  // Fatura bilgileri: fatura adresinin metadata'sından (eski sepette address_2 metninden).
  const invoice = readInvoiceInfo(cart?.billing_address)
  const invoiceLines = invoiceSummaryLines(invoice)
  // Eski sepetlerde address_2 vergi bilgisini taşıyordu; adres satırı olarak gösterilmez.
  const line2 = (a?: { address_2?: string | null } | null) =>
    a?.address_2 && !isLegacyTaxLine(a.address_2) ? a.address_2 : ""

  return (
    <div className="bg-white">
      <div className="flex flex-row items-center justify-between mb-6">
        <Heading
          level="h2"
          className="flex flex-row text-3xl-regular gap-x-2 items-baseline"
        >
          Teslimat Adresi
          {!isOpen && <CircleCheck size={16} />}
        </Heading>
        {!isOpen && cart?.shipping_address && (
          <Text>
            <button
              onClick={handleEdit}
              className="text-ui-fg-interactive hover:text-ui-fg-interactive-hover"
              data-testid="edit-address-button"
            >
              Düzenle
            </button>
          </Text>
        )}
      </div>
      {isOpen ? (
        <form action={formAction}>
          <div className="pb-8">
            <ShippingAddress
              customer={customer}
              checked={sameAsBilling}
              onChange={toggleSameAsBilling}
              cart={cart}
            />

            {!sameAsBilling && (
              <div>
                <Heading
                  level="h2"
                  className="text-3xl-regular gap-x-4 pb-6 pt-8"
                >
                  Fatura adresi
                </Heading>

                <BillingAddress cart={cart} />
              </div>
            )}

            <InvoiceFields initial={invoice} />
            <SubmitButton className="mt-6" data-testid="submit-address-button">
              Teslimata devam et
            </SubmitButton>
            <ErrorMessage error={message} data-testid="address-error-message" />
          </div>
        </form>
      ) : (
        <div>
          <div className="text-small-regular">
            {cart && cart.shipping_address ? (
              <div className="flex items-start gap-x-8">
                <div className="flex items-start gap-x-1 w-full">
                  <div
                    className="flex flex-col w-1/3"
                    data-testid="shipping-address-summary"
                  >
                    <Text className="txt-medium-plus text-ui-fg-base mb-1">
                      Teslimat Adresi
                    </Text>
                    <Text className="txt-medium text-ui-fg-subtle">
                      {cart.shipping_address.first_name}{" "}
                      {cart.shipping_address.last_name}
                    </Text>
                    <Text className="txt-medium text-ui-fg-subtle">
                      {cart.shipping_address.address_1}{" "}
                      {line2(cart.shipping_address)}
                    </Text>
                    <Text className="txt-medium text-ui-fg-subtle">
                      {[cart.shipping_address.postal_code, addressPlace(cart.shipping_address)]
                        .filter(Boolean)
                        .join(" ")}
                    </Text>
                    <Text className="txt-medium text-ui-fg-subtle">
                      {cart.shipping_address.country_code?.toUpperCase()}
                    </Text>
                  </div>

                  <div
                    className="flex flex-col w-1/3 "
                    data-testid="shipping-contact-summary"
                  >
                    <Text className="txt-medium-plus text-ui-fg-base mb-1">
                      İletişim
                    </Text>
                    <Text className="txt-medium text-ui-fg-subtle">
                      {formatTrPhone(cart.shipping_address.phone)}
                    </Text>
                    <Text className="txt-medium text-ui-fg-subtle">
                      {cart.email}
                    </Text>
                  </div>

                  <div
                    className="flex flex-col w-1/3"
                    data-testid="billing-address-summary"
                  >
                    <Text className="txt-medium-plus text-ui-fg-base mb-1">
                      Fatura Adresi
                    </Text>

                    {sameAsBilling ? (
                      <Text className="txt-medium text-ui-fg-subtle">
                        Fatura ve teslimat adresi aynı.
                      </Text>
                    ) : (
                      <>
                        <Text className="txt-medium text-ui-fg-subtle">
                          {cart.billing_address?.first_name}{" "}
                          {cart.billing_address?.last_name}
                        </Text>
                        <Text className="txt-medium text-ui-fg-subtle">
                          {cart.billing_address?.address_1}{" "}
                          {line2(cart.billing_address)}
                        </Text>
                        <Text className="txt-medium text-ui-fg-subtle">
                          {[cart.billing_address?.postal_code, addressPlace(cart.billing_address)]
                            .filter(Boolean)
                            .join(" ")}
                        </Text>
                        <Text className="txt-medium text-ui-fg-subtle">
                          {cart.billing_address?.country_code?.toUpperCase()}
                        </Text>
                      </>
                    )}
                    {invoiceLines.length > 0 && (
                      <div className="mt-2 flex flex-col" data-testid="invoice-summary">
                        {invoiceLines.map((l, i) => (
                          <Text
                            key={i}
                            className={i === 0 ? "txt-medium-plus text-ui-fg-base" : "txt-medium text-ui-fg-subtle"}
                          >
                            {l}
                          </Text>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <div>
                <Spinner />
              </div>
            )}
          </div>
        </div>
      )}
      <Divider className="mt-8" />
    </div>
  )
}

export default Addresses
