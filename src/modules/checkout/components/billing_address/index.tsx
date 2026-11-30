import { StoreCart } from "types/store"
import Input from "@modules/common/components/input"
import Select from "@modules/common/components/select"
import { PhoneInput } from "@modules/common/components/validated-input"
import { TR_CITIES_DISTRICTS } from "@lib/util/tr-cities-districts"
import { initialCountryCode, isTurkey } from "@lib/util/country"
import { isLegacyTaxLine } from "@lib/util/tax-id"
import React, { useState } from "react"
import { useTranslations } from "next-intl"
import CountrySelect from "../country-select"

/**
 * Teslimat adresinden farklı fatura adresi. Fatura tipi ve vergi numaraları
 * burada değil, her zaman görünen "Fatura bilgileri" bloğundadır
 * (invoice-fields); onlar fatura adresinin metadata'sına yazılır.
 */
const BillingAddress = ({ cart }: { cart: StoreCart | null }) => {
  const t = useTranslations("billingAddress")
  const billing = cart?.billing_address
  // TR: geçersiz İl/İlçe değerlerini (eski/bozuk kayıt) boşa çevir; kullanıcı doğru seçer.
  // Bölgede tek ülke varsa (Türkiye) ön-seçili gelir ki İl/İlçe hemen görünsün.
  const billingCountry = initialCountryCode(billing?.country_code, cart?.region)
  const rawBillingCity = billing?.city || ""
  const rawBillingProvince = billing?.province || ""
  const initBillingCity =
    isTurkey(billingCountry) && !Object.prototype.hasOwnProperty.call(TR_CITIES_DISTRICTS, rawBillingCity)
      ? ""
      : rawBillingCity
  const initBillingProvince =
    isTurkey(billingCountry) &&
    !(initBillingCity && TR_CITIES_DISTRICTS[initBillingCity]?.includes(rawBillingProvince))
      ? ""
      : rawBillingProvince

  const [formData, setFormData] = useState<Record<string, string>>({
    "billing_address.first_name": billing?.first_name || "",
    "billing_address.last_name": billing?.last_name || "",
    "billing_address.address_1": billing?.address_1 || "",
    // Eski sepetlerde address_2 vergi bilgisini taşıyordu ("TCKN: …"); o metin
    // adres satırı değildir, forma gelmez (fatura bilgileri bloğunda okunur).
    "billing_address.address_2": isLegacyTaxLine(billing?.address_2) ? "" : billing?.address_2 || "",
    "billing_address.company": billing?.company || "",
    "billing_address.postal_code": billing?.postal_code || "",
    "billing_address.city": initBillingCity,
    "billing_address.country_code": billingCountry,
    "billing_address.province": initBillingProvince,
    "billing_address.phone": billing?.phone || "",
  })

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target
    setFormData((prev) => {
      const updated = { ...prev, [name]: value }
      if (name === "billing_address.country_code" && isTurkey(value)) {
        updated["billing_address.city"] = ""
        updated["billing_address.province"] = ""
      }
      if (name === "billing_address.city" && isTurkey(prev["billing_address.country_code"])) {
        updated["billing_address.province"] = ""
      }
      return updated
    })
  }

  const isTr = isTurkey(formData["billing_address.country_code"])

  return (
    <div className="grid grid-cols-2 gap-4">
      <Input
        label={t("firstName")}
        name="billing_address.first_name"
        autoComplete="given-name"
        value={formData["billing_address.first_name"]}
        onChange={handleChange}
        required
        data-testid="billing-first-name-input"
      />
      <Input
        label={t("lastName")}
        name="billing_address.last_name"
        autoComplete="family-name"
        value={formData["billing_address.last_name"]}
        onChange={handleChange}
        required
        data-testid="billing-last-name-input"
      />
      <div className="col-span-2">
        <Input
          label="Adres (mahalle, cadde, sokak)"
          name="billing_address.address_1"
          autoComplete="billing address-line1"
          value={formData["billing_address.address_1"]}
          onChange={handleChange}
          required
          data-testid="billing-address-input"
        />
      </div>
      <Input
        label="Bina no, kat, daire"
        name="billing_address.address_2"
        autoComplete="billing address-line2"
        value={formData["billing_address.address_2"]}
        onChange={handleChange}
        data-testid="billing-address-2-input"
      />
      <Input
        label={t("postalCode")}
        name="billing_address.postal_code"
        autoComplete="billing postal-code"
        value={formData["billing_address.postal_code"]}
        onChange={handleChange}
        required
        data-testid="billing-postal-input"
      />
      <CountrySelect
        name="billing_address.country_code"
        autoComplete="billing country"
        region={cart?.region}
        value={formData["billing_address.country_code"]}
        onChange={handleChange}
        required
        data-testid="billing-country-select"
      />
      {isTr ? (
        <Select
          label={t("cityProvince")}
          name="billing_address.city"
          value={formData["billing_address.city"]}
          onChange={handleChange}
          required
          data-testid="billing-city-select"
        >
          <option value="" disabled hidden>
            {t("selectCity")}
          </option>
          {Object.keys(TR_CITIES_DISTRICTS).map((city) => (
            <option key={city} value={city}>
              {city}
            </option>
          ))}
        </Select>
      ) : (
        <Input
          label={t("city")}
          name="billing_address.city"
          autoComplete="billing address-level2"
          value={formData["billing_address.city"]}
          onChange={handleChange}
          required
          data-testid="billing-city-input"
        />
      )}
      {isTr ? (
        <Select
          label={t("district")}
          name="billing_address.province"
          value={formData["billing_address.province"]}
          onChange={handleChange}
          required
          data-testid="billing-province-select"
          disabled={!formData["billing_address.city"]}
        >
          <option value="" disabled hidden>
            {t("selectDistrict")}
          </option>
          {formData["billing_address.city"] &&
            TR_CITIES_DISTRICTS[formData["billing_address.city"]]?.map((district) => (
              <option key={district} value={district}>
                {district}
              </option>
            ))}
        </Select>
      ) : (
        <Input
          label={t("districtArea")}
          name="billing_address.province"
          autoComplete="billing address-level1"
          value={formData["billing_address.province"]}
          onChange={handleChange}
          data-testid="billing-province-input"
        />
      )}
      <PhoneInput
        label="Telefon (boşsa teslimat telefonu)"
        name="billing_address.phone"
        value={formData["billing_address.phone"]}
        onChange={handleChange}
        data-testid="billing-phone-input"
      />
      <input type="hidden" name="billing_address.company" value={formData["billing_address.company"]} />
    </div>
  )
}

export default BillingAddress
