"use client"

import React, { useActionState, useEffect, useMemo } from "react"

import Input from "@modules/common/components/input"
import { PhoneInput } from "@modules/common/components/validated-input"
import AddressRegionFields from "../address-card/address-region-fields"

import { addCustomerAddress, updateCustomerAddress } from "@lib/data/customer"
import { addressPlace } from "@lib/util/checkout"
import { normalizeCountryCode } from "@lib/util/country"
import { StoreCustomer, StoreRegion } from "types/store"
import AccountInfo from "../account-info"

type MyInformationProps = {
  customer: StoreCustomer
  regions: StoreRegion[]
}

const ProfileBillingAddress: React.FC<MyInformationProps> = ({
  customer,
  regions,
}) => {
  const regionOptions = useMemo(() => {
    return (
      regions
        ?.map((region) => {
          return region.countries?.map((country) => ({
            value: normalizeCountryCode(country.iso_2),
            label: country.display_name,
          }))
        })
        .flat() || []
    )
  }, [regions])

  // İl/ilçe alanları Türkiye'nin bölgesiyle (yoksa ilk bölge) çizilir.
  const region = useMemo(
    () => regions?.find((r) => r.countries?.some((c) => normalizeCountryCode(c.iso_2) === "tr")) ?? regions?.[0],
    [regions]
  )

  const [successState, setSuccessState] = React.useState(false)

  const billingAddress = customer.addresses?.find(
    (addr) => addr.is_default_billing
  )

  const initialState: Record<string, unknown> = {
    isDefaultBilling: true,
    isDefaultShipping: false,
    error: false,
    success: false,
  }

  if (billingAddress) {
    initialState.addressId = billingAddress.id
  }

  const [state, formAction] = useActionState(
    billingAddress ? updateCustomerAddress : addCustomerAddress,
    initialState
  )

  const clearState = () => {
    setSuccessState(false)
  }

  useEffect(() => {
    setSuccessState(!!state.success)
  }, [state])

  const currentInfo = useMemo(() => {
    if (!billingAddress) {
      return "Fatura adresi yok"
    }

    const country =
      regionOptions?.find(
        (country) => country?.value === normalizeCountryCode(billingAddress.country_code)
      )?.label || billingAddress.country_code?.toUpperCase()

    return (
      <div className="flex flex-col font-semibold" data-testid="current-info">
        <span>
          {billingAddress.first_name} {billingAddress.last_name}
        </span>
        <span>{billingAddress.company}</span>
        <span>
          {billingAddress.address_1}
          {billingAddress.address_2 ? `, ${billingAddress.address_2}` : ""}
        </span>
        <span>
          {[billingAddress.postal_code, addressPlace(billingAddress)].filter(Boolean).join(" ")}
        </span>
        <span>{country}</span>
      </div>
    )
  }, [billingAddress, regionOptions])

  return (
    <form action={formAction} onReset={() => clearState()} className="w-full">
      <input type="hidden" name="addressId" value={billingAddress?.id} />
      <AccountInfo
        label="Fatura adresi"
        currentInfo={currentInfo}
        isSuccess={successState}
        isError={!!state.error}
        clearState={clearState}
        data-testid="account-billing-address-editor"
      >
        <div className="grid grid-cols-1 gap-y-2">
          <div className="grid grid-cols-2 gap-x-2">
            <Input
              label="Ad"
              name="first_name"
              defaultValue={billingAddress?.first_name || undefined}
              required
              data-testid="billing-first-name-input"
            />
            <Input
              label="Soyad"
              name="last_name"
              defaultValue={billingAddress?.last_name || undefined}
              required
              data-testid="billing-last-name-input"
            />
          </div>
          <Input
            label="Şirket"
            name="company"
            defaultValue={billingAddress?.company || undefined}
            data-testid="billing-company-input"
          />
          <PhoneInput
            label="Telefon"
            name="phone"
            required
            defaultValue={billingAddress?.phone || customer?.phone || ""}
            data-testid="billing-phone-input"
          />
          <Input
            label="Adres"
            name="address_1"
            defaultValue={billingAddress?.address_1 || undefined}
            required
            data-testid="billing-address-1-input"
          />
          <Input
            label="Daire, kat, vb."
            name="address_2"
            defaultValue={billingAddress?.address_2 || undefined}
            data-testid="billing-address-2-input"
          />
          <Input
            label="Posta kodu"
            name="postal_code"
            defaultValue={billingAddress?.postal_code || undefined}
            required
            data-testid="billing-postcal-code-input"
          />
          {/* Adres defteriyle aynı il/ilçe seçimi: il → city, ilçe → province. */}
          {region && (
            <AddressRegionFields
              region={region}
              defaultCountryCode={billingAddress?.country_code}
              defaultCity={billingAddress?.city}
              defaultProvince={billingAddress?.province}
            />
          )}
        </div>
      </AccountInfo>
    </form>
  )
}

export default ProfileBillingAddress
