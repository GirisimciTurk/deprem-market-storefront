import { StoreAddress, StoreCart, StoreCustomer, StoreCustomerAddress } from "types/store"
import Checkbox from "@modules/common/components/checkbox"
import Input from "@modules/common/components/input"
import Select from "@modules/common/components/select"
import { TR_CITIES_DISTRICTS } from "@lib/util/tr-cities-districts"
import compareAddresses from "@lib/util/compare-addresses"
import { initialCountryCode, isTurkey, normalizeCountryCode } from "@lib/util/country"
import { normalizeTrPhone } from "@lib/util/phone"
import { hasValidRegion, isAddressComplete } from "@lib/util/checkout"
import { PhoneInput } from "@modules/common/components/validated-input"
import { Home, Briefcase, MapPin, Plus, ChevronLeft, CircleCheck } from "lucide-react"
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react"
import CountrySelect from "../country-select"

const labelIcon = (name?: string | null) => {
  const n = String(name || "").toLocaleLowerCase("tr")
  if (n.includes("ev")) return Home
  if (n.includes("iş") || n.includes("is")) return Briefcase
  return MapPin
}

/** Karşılaştırma için: ülke kodu küçük harf, telefon "+90…" biçiminde. */
const comparable = (a: StoreAddress) => ({
  ...a,
  country_code: normalizeCountryCode(a.country_code),
  phone: normalizeTrPhone(a.phone) ?? a.phone ?? "",
})

const ShippingAddress = ({
  customer,
  cart,
  checked,
  onChange,
}: {
  customer: StoreCustomer | null
  cart: StoreCart | null
  checked: boolean
  onChange: () => void
}) => {
  const [formData, setFormData] = useState<Record<string, string>>({
    "shipping_address.first_name": cart?.shipping_address?.first_name || "",
    "shipping_address.last_name": cart?.shipping_address?.last_name || "",
    "shipping_address.address_1": cart?.shipping_address?.address_1 || "",
    "shipping_address.address_2": cart?.shipping_address?.address_2 || "",
    "shipping_address.company": cart?.shipping_address?.company || "",
    "shipping_address.postal_code": cart?.shipping_address?.postal_code || "",
    "shipping_address.city": cart?.shipping_address?.city || "",
    // Mağaza yalnız Türkiye'ye satar: bölgede tek ülke varsa ön-seçili gelir,
    // İl/İlçe seçimleri hemen görünür.
    "shipping_address.country_code": initialCountryCode(cart?.shipping_address?.country_code, cart?.region),
    "shipping_address.province": cart?.shipping_address?.province || "",
    "shipping_address.phone": cart?.shipping_address?.phone || "",
    email: cart?.email || "",
  })

  const countriesInRegion = useMemo(
    () => cart?.region?.countries?.map((c) => normalizeCountryCode(c.iso_2)),
    [cart?.region]
  )

  // Bölgedeki kayıtlı adresler. cart fetch'inde region.countries gelmeyebilir →
  // countriesInRegion undefined olursa filtre TÜM adresleri eler ve hiç kart
  // gösterilmezdi. Bu yüzden: ülke listesi yoksa tüm adresleri göster (fallback).
  const addressesInRegion = useMemo(() => {
    const all = customer?.addresses ?? []
    if (!countriesInRegion || countriesInRegion.length === 0) return all
    return all.filter(
      (a) => !!a.country_code && countriesInRegion.includes(normalizeCountryCode(a.country_code))
    )
  }, [customer?.addresses, countriesInRegion])
  const hasSaved = addressesInRegion.length > 0

  // Mod: kayıtlı adres varsa hızlı "seç" modu; yoksa manuel form.
  const [mode, setMode] = useState<"saved" | "manual">(
    hasSaved ? "saved" : "manual"
  )
  // Kart tıklamasıyla seçildiğinde formu otomatik gönder (teslimat adımına geç).
  const [pendingSubmit, setPendingSubmit] = useState(false)
  // Seçilen kayıtlı adreste telefon ya da geçerli il/ilçe yoksa form
  // tamamlanmak üzere açılır; bu not formun üstünde görünür.
  const [incompleteNote, setIncompleteNote] = useState<string | null>(null)
  const rootRef = useRef<HTMLDivElement>(null)

  // Yalnız bölgeye (ülke ön-seçimi) ve kararlı setFormData'ya bağlı.
  const region = cart?.region
  const setFormAddress = useCallback((
    address?: StoreAddress,
    email?: string
  ) => {
    if (address) {
      const countryCode = initialCountryCode(address?.country_code, region)
      let city = address?.city || ""
      let province = address?.province || ""
      // TR: yalnız geçerli İl/İlçe değerlerini ön-doldur (bozuk kayıtlar boş kalsın).
      if (isTurkey(countryCode)) {
        const cityValid = Object.prototype.hasOwnProperty.call(
          TR_CITIES_DISTRICTS,
          city
        )
        city = cityValid ? city : ""
        province =
          city && TR_CITIES_DISTRICTS[city]?.includes(province) ? province : ""
      }
      setFormData((prevState: Record<string, string>) => ({
        ...prevState,
        "shipping_address.first_name": address?.first_name || "",
        "shipping_address.last_name": address?.last_name || "",
        "shipping_address.address_1": address?.address_1 || "",
        "shipping_address.address_2": address?.address_2 || "",
        "shipping_address.company": address?.company || "",
        "shipping_address.postal_code": address?.postal_code || "",
        "shipping_address.city": city,
        "shipping_address.country_code": countryCode,
        "shipping_address.province": province,
        "shipping_address.phone": address?.phone || "",
      }))
    }

    if (email) {
      setFormData((prevState: Record<string, string>) => ({
        ...prevState,
        email: email,
      }))
    }
  }, [region])

  // Sepet (sunucudan yeniden) gelince formu ondan doldur. Müşteri ve bölge de
  // aynı sunucu çiziminden gelir; ayrı başına değişmezler.
  const customerEmail = customer?.email
  useEffect(() => {
    if (cart && cart.shipping_address) {
      setFormAddress(cart?.shipping_address, cart?.email)
    }

    if (cart && !cart.email && customerEmail) {
      setFormAddress(undefined, customerEmail)
    }
  }, [cart, customerEmail, setFormAddress])

  // Seçili kartı ID ile takip et (compareAddresses null/"" farkında kırılgan).
  const [selectedId, setSelectedId] = useState<string>("")

  // İlk açılış: sepette adres varsa eşleşen kartı vurgula; yoksa varsayılanı ön-doldur.
  // Gövde didInit ile yalnız bir kez (hasSaved'in ilk doğru olduğu çizimde) çalışır;
  // diğer bağımlılıklar o çizimin değerlerini okumak için.
  const didInit = useRef(false)
  const cartShippingAddress = cart?.shipping_address
  useEffect(() => {
    if (didInit.current || !hasSaved) return
    didInit.current = true
    if (cartShippingAddress?.address_1) {
      const match = addressesInRegion.find((a) =>
        compareAddresses(comparable(a), comparable(cartShippingAddress))
      )
      if (match) setSelectedId(match.id)
    } else {
      const pre =
        addressesInRegion.find((a) => a.is_default_shipping) ||
        addressesInRegion[0]
      // Eksik (telefonsuz ya da il/ilçesi geçersiz) adres ön-seçilmez.
      if (pre && isAddressComplete(pre)) {
        setSelectedId(pre.id)
        setFormAddress(pre as StoreAddress, customerEmail || undefined)
      }
    }
  }, [hasSaved, addressesInRegion, cartShippingAddress, customerEmail, setFormAddress])

  // Kart seçilince: vurgula + formu doldur + (fatura adresi aynıysa) otomatik gönder.
  const handlePickSaved = (address: StoreCustomerAddress) => {
    setSelectedId(address.id)
    setFormAddress(address as StoreAddress, customer?.email || undefined)
    // Eksik adres otomatik gönderilmez: form, eksikleri tamamlamak üzere açılır.
    if (!isAddressComplete(address)) {
      const missing = [
        !normalizeTrPhone(address.phone) && "telefon",
        !hasValidRegion(address) && "il/ilçe",
      ].filter(Boolean)
      setIncompleteNote(
        `Seçtiğiniz adreste ${missing.join(" ve ")} bilgisi eksik ya da geçersiz. Lütfen aşağıda tamamlayın.`
      )
      setMode("manual")
      return
    }
    setIncompleteNote(null)
    if (checked) setPendingSubmit(true)
  }

  // pendingSubmit + formData güncellendikten SONRA formu gönder (gizli alanlar hazır).
  useEffect(() => {
    if (pendingSubmit) {
      rootRef.current?.closest("form")?.requestSubmit()
      setPendingSubmit(false)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingSubmit, formData])

  const handleChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLInputElement | HTMLSelectElement
    >
  ) => {
    const { name, value } = e.target
    setFormData((prev) => {
      const updated = { ...prev, [name]: value }
      if (name === "shipping_address.country_code" && isTurkey(value)) {
        updated["shipping_address.city"] = ""
        updated["shipping_address.province"] = ""
      }
      if (
        name === "shipping_address.city" &&
        isTurkey(prev["shipping_address.country_code"])
      ) {
        updated["shipping_address.province"] = ""
      }
      return updated
    })
  }

  // Manuel formdaki tüm shipping_address.* + email alanları (gizli kopya — kayıtlı
  // mod gönderiminde server action'a taşınır; required YOK ki gizli alan validasyonu kırılmasın).
  const hiddenFields = (
    <>
      {Object.entries(formData).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}
    </>
  )

  return (
    <div ref={rootRef}>
      {/* ---------- KAYITLI ADRES SEÇİMİ (hızlı) ---------- */}
      {mode === "saved" && hasSaved ? (
        <div className="flex flex-col gap-y-4">
          <p className="text-small-regular text-ui-fg-subtle">
            {`Merhaba ${customer?.first_name || ""}, teslimat adresini seç — tıklayınca otomatik devam edilir.`}
          </p>
          <div className="grid grid-cols-1 small:grid-cols-2 gap-4">
            {addressesInRegion.map((a) => {
              const Icon = labelIcon(a.address_name)
              const isSel = selectedId === a.id
              return (
                <button
                  key={a.id}
                  type="button"
                  onClick={() => handlePickSaved(a)}
                  data-testid="saved-address-card"
                  className={`relative text-left border-2 rounded-rounded p-4 transition-colors ${
                    isSel
                      ? "border-brand-600 bg-brand-50"
                      : "border-ui-border-base hover:border-brand-300"
                  }`}
                >
                  {isSel && (
                    <CircleCheck size={16} className="absolute top-3 right-3 text-brand-600" />
                  )}
                  {a.address_name && (
                    <div className="flex items-center gap-1.5 mb-1.5 text-brand-700">
                      <Icon size={14} />
                      <span className="text-xs font-bold uppercase tracking-wider">
                        {a.address_name}
                      </span>
                    </div>
                  )}
                  <div className="text-base-semi">
                    {a.first_name} {a.last_name}
                  </div>
                  <div className="text-small-regular text-ui-fg-subtle mt-1 leading-relaxed">
                    <div>
                      {a.address_1}
                      {a.address_2 ? `, ${a.address_2}` : ""}
                    </div>
                    <div>
                      {a.province ? `${a.province}, ` : ""}
                      {a.city}
                      {a.postal_code ? ` ${a.postal_code}` : ""}
                    </div>
                    {a.phone && <div>{a.phone}</div>}
                  </div>
                </button>
              )
            })}

            {/* Yeni adres ile devam */}
            <button
              type="button"
              onClick={() => setMode("manual")}
              data-testid="new-address-card"
              className="border-2 border-dashed border-ui-border-base rounded-rounded p-4 flex flex-col items-center justify-center gap-2 text-ui-fg-subtle hover:border-brand-400 hover:text-brand-600 transition-colors min-h-[120px]"
            >
              <span className="w-9 h-9 rounded-full bg-brand-50 text-brand-600 flex items-center justify-center">
                <Plus size={18} />
              </span>
              <span className="text-small-regular font-semibold">
                Yeni adres gir
              </span>
            </button>
          </div>

          {/* same-as-billing seçeneği seç-modunda da görünür (kapatılırsa fatura adresi açılır) */}
          <div className="mt-2">
            <Checkbox
              label="Fatura adresi teslimat adresiyle aynı"
              name="same_as_billing"
              checked={checked}
              onChange={onChange}
              data-testid="billing-address-checkbox"
            />
          </div>

          {hiddenFields}
        </div>
      ) : (
        /* ---------- MANUEL FORM (yeni/farklı adres) ---------- */
        <>
          {incompleteNote && (
            <div
              role="alert"
              className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900"
              data-testid="incomplete-address-note"
            >
              {incompleteNote}
            </div>
          )}
          {hasSaved && (
            <button
              type="button"
              onClick={() => {
                setIncompleteNote(null)
                setMode("saved")
              }}
              className="flex items-center gap-1 text-small-regular text-ui-fg-interactive hover:text-ui-fg-interactive-hover mb-4"
            >
              <ChevronLeft size={16} /> Kayıtlı adreslerimden seç
            </button>
          )}
          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Ad"
              name="shipping_address.first_name"
              autoComplete="given-name"
              value={formData["shipping_address.first_name"]}
              onChange={handleChange}
              required
              data-testid="shipping-first-name-input"
            />
            <Input
              label="Soyad"
              name="shipping_address.last_name"
              autoComplete="family-name"
              value={formData["shipping_address.last_name"]}
              onChange={handleChange}
              required
              data-testid="shipping-last-name-input"
            />
            <div className="col-span-2">
              <Input
                label="Adres (mahalle, cadde, sokak)"
                name="shipping_address.address_1"
                autoComplete="address-line1"
                value={formData["shipping_address.address_1"]}
                onChange={handleChange}
                required
                data-testid="shipping-address-input"
              />
            </div>
            <Input
              label="Bina no, kat, daire"
              name="shipping_address.address_2"
              autoComplete="address-line2"
              value={formData["shipping_address.address_2"]}
              onChange={handleChange}
              data-testid="shipping-address-2-input"
            />
            <Input
              label="Şirket (opsiyonel)"
              name="shipping_address.company"
              value={formData["shipping_address.company"]}
              onChange={handleChange}
              autoComplete="organization"
              data-testid="shipping-company-input"
            />
            <CountrySelect
              name="shipping_address.country_code"
              autoComplete="country"
              region={cart?.region}
              value={formData["shipping_address.country_code"]}
              onChange={handleChange}
              required
              data-testid="shipping-country-select"
            />
            <Input
              label="Posta Kodu"
              name="shipping_address.postal_code"
              autoComplete="postal-code"
              value={formData["shipping_address.postal_code"]}
              onChange={handleChange}
              required
              data-testid="shipping-postal-code-input"
            />
            {isTurkey(formData["shipping_address.country_code"]) ? (
              <Select
                label="Şehir (İl)"
                name="shipping_address.city"
                value={formData["shipping_address.city"]}
                onChange={handleChange}
                required
                data-testid="shipping-city-select"
              >
                <option value="" disabled hidden>
                  Şehir Seçiniz
                </option>
                {Object.keys(TR_CITIES_DISTRICTS).map((city) => (
                  <option key={city} value={city}>
                    {city}
                  </option>
                ))}
              </Select>
            ) : (
              <Input
                label="Şehir"
                name="shipping_address.city"
                autoComplete="address-level2"
                value={formData["shipping_address.city"]}
                onChange={handleChange}
                required
                data-testid="shipping-city-input"
              />
            )}
            {isTurkey(formData["shipping_address.country_code"]) ? (
              <Select
                label="İlçe"
                name="shipping_address.province"
                value={formData["shipping_address.province"]}
                onChange={handleChange}
                required
                data-testid="shipping-province-select"
                disabled={!formData["shipping_address.city"]}
              >
                <option value="" disabled hidden>
                  İlçe Seçiniz
                </option>
                {formData["shipping_address.city"] &&
                  TR_CITIES_DISTRICTS[formData["shipping_address.city"]]?.map(
                    (district) => (
                      <option key={district} value={district}>
                        {district}
                      </option>
                    )
                  )}
              </Select>
            ) : (
              <Input
                label="İlçe / Semt"
                name="shipping_address.province"
                autoComplete="address-level1"
                value={formData["shipping_address.province"]}
                onChange={handleChange}
                data-testid="shipping-province-input"
              />
            )}
          </div>
          <div className="my-8">
            <Checkbox
              label="Fatura adresi teslimat adresiyle aynı"
              name="same_as_billing"
              checked={checked}
              onChange={onChange}
              data-testid="billing-address-checkbox"
            />
          </div>
          <div className="grid grid-cols-2 gap-4 mb-4">
            <Input
              label="E-posta"
              name="email"
              type="email"
              title="Geçerli bir e-posta adresi girin."
              autoComplete="email"
              value={formData.email}
              onChange={handleChange}
              required
              data-testid="shipping-email-input"
            />
            <PhoneInput
              label="Telefon"
              name="shipping_address.phone"
              value={formData["shipping_address.phone"]}
              onChange={handleChange}
              required
              data-testid="shipping-phone-input"
            />
          </div>
        </>
      )}
    </div>
  )
}

export default ShippingAddress
