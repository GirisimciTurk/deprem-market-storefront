"use client"
import { CircleCheck, Loader2 } from "lucide-react"
import { Radio, RadioGroup } from "@headlessui/react"
import { setShippingMethod } from "@lib/data/cart"
import { calculatePriceForShippingOption } from "@lib/data/fulfillment"
import { convertToLocale } from "@lib/util/money"
import { deliveryLineLabel, isQuoteBlocked, isSellerDelivery } from "@lib/util/delivery"
import { deliveryOptionLabel } from "@lib/util/checkout"
import type { ShippingQuote } from "@lib/util/free-shipping"
import DeliveryQuoteNotice from "@modules/shipping/components/delivery-quote-notice"
import { StoreAddress, StoreCart, StoreCartShippingOption } from "types/store"
import ErrorMessage from "@modules/checkout/components/error-message"
import Divider from "@modules/common/components/divider"
import RadioMark from "@modules/common/components/radio"
import { Button, clx, Heading, Text } from "@modules/common/components/ui"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { useEffect, useMemo, useRef, useState } from "react"

const PICKUP_OPTION_ON = "__PICKUP_ON"
const PICKUP_OPTION_OFF = "__PICKUP_OFF"

type ShippingProps = {
  cart: StoreCart
  availableShippingMethods: StoreCartShippingOption[] | null
  /** dtm'nin kargo teklifi: mağaza teslimatı grupları ve teslim edilemeyen iller. */
  shippingQuote?: ShippingQuote | null
}

function formatAddress(address: StoreAddress) {
  if (!address) {
    return ""
  }

  let ret = ""

  if (address.address_1) {
    ret += ` ${address.address_1}`
  }

  if (address.address_2) {
    ret += `, ${address.address_2}`
  }

  if (address.postal_code) {
    ret += `, ${address.postal_code} ${address.city}`
  }

  if (address.country_code) {
    ret += `, ${address.country_code.toUpperCase()}`
  }

  return ret
}

const Shipping: React.FC<ShippingProps> = ({
  cart,
  availableShippingMethods,
  shippingQuote = null,
}) => {
  const [isLoading, setIsLoading] = useState(false)
  const [isLoadingPrices, setIsLoadingPrices] = useState(true)

  const [showPickupOptions, setShowPickupOptions] =
    useState<string>(PICKUP_OPTION_OFF)
  const [calculatedPricesMap, setCalculatedPricesMap] = useState<
    Record<string, number>
  >({})
  const [error, setError] = useState<string | null>(null)
  const [shippingMethodId, setShippingMethodId] = useState<string | null>(
    cart.shipping_methods?.at(-1)?.shipping_option_id || null
  )

  const searchParams = useSearchParams()
  const router = useRouter()
  const pathname = usePathname()

  const isOpen = searchParams.get("step") === "delivery"

  // Mağaza teslimatı: arka uç teslim edilemeyen sepete seçenek sunmaz; adım
  // nedenini yazar ve ödemeye geçirmez. Tüm gruplar mağaza teslimatıysa
  // seçenek kargo firması adıyla değil "Mağaza teslimatı" diye görünür.
  const blocked = isQuoteBlocked(shippingQuote)
  const quoteSellers = shippingQuote?.sellers ?? []
  const sellerGroups = quoteSellers.filter(isSellerDelivery)
  const allSeller = quoteSellers.length > 0 && sellerGroups.length === quoteSellers.length
  // Seçeneğin adı teklifin gruplarından (taşıyıcı adı ve sabit süre yazılmaz).
  const label = deliveryOptionLabel(shippingQuote)

  // Seçenek listeleri yalnız sunucudan gelen liste değişince yeniden kurulur
  // (aşağıdaki fiyat etkisi bunlara bağlı).
  const _shippingMethods = useMemo(
    () =>
      availableShippingMethods?.filter((sm) => {
        const isPickup =
          sm.service_zone?.fulfillment_set?.type === "pickup"

        if (isPickup) {
          return false
        }

        // Hide flat-rate options that have no resolvable price (e.g. legacy
        // shipping options without a price for the current region). These would
        // otherwise render as "NaN TL".
        if (sm.price_type === "flat") {
          return typeof sm.amount === "number" && Number.isFinite(sm.amount)
        }

        return true
      }),
    [availableShippingMethods]
  )

  const _pickupMethods = useMemo(
    () =>
      availableShippingMethods?.filter(
        (sm) => sm.service_zone?.fulfillment_set?.type === "pickup"
      ),
    [availableShippingMethods]
  )

  const hasPickupOptions = !!_pickupMethods?.length

  // Seçili yöntem yalnız seçenekler (yeniden) yüklenince okunur: kullanıcının
  // seçimi değişince fiyatlar yeniden hesaplanmaz.
  const shippingMethodIdRef = useRef(shippingMethodId)
  useEffect(() => {
    shippingMethodIdRef.current = shippingMethodId
  })

  useEffect(() => {
    setIsLoadingPrices(true)

    if (_shippingMethods?.length) {
      const promises = _shippingMethods
        .filter((sm) => sm.price_type === "calculated")
        .map((sm) => calculatePriceForShippingOption(sm.id, cart.id))

      if (promises.length) {
        Promise.allSettled(promises).then((res) => {
          const pricesMap: Record<string, number> = {}
          res
            .filter((r) => r.status === "fulfilled")
            .forEach((p) => {
              if (p.value?.id) {
                pricesMap[p.value.id] = p.value.amount ?? 0
              }
            })

          setCalculatedPricesMap(pricesMap)
          setIsLoadingPrices(false)
        })
      }
    }

    if (_pickupMethods?.find((m) => m.id === shippingMethodIdRef.current)) {
      setShowPickupOptions(PICKUP_OPTION_ON)
    }
  }, [_shippingMethods, _pickupMethods, cart.id])

  const handleEdit = () => {
    router.push(pathname + "?step=delivery", { scroll: false })
  }

  const handleSubmit = () => {
    router.push(pathname + "?step=payment", { scroll: false })
  }

  const handleSetShippingMethod = async (
    id: string,
    variant: "shipping" | "pickup"
  ) => {
    setError(null)

    if (variant === "pickup") {
      setShowPickupOptions(PICKUP_OPTION_ON)
    } else {
      setShowPickupOptions(PICKUP_OPTION_OFF)
    }

    let currentId: string | null = null
    setIsLoading(true)
    setShippingMethodId((prev) => {
      currentId = prev
      return id
    })

    await setShippingMethod({ cartId: cart.id, shippingMethodId: id })
      .catch((err) => {
        setShippingMethodId(currentId)

        setError(err.message)
      })
      .finally(() => {
        setIsLoading(false)
      })
  }

  useEffect(() => {
    setError(null)
  }, [isOpen])

  return (
    <div className="bg-white">
      <div className="flex flex-row items-center justify-between mb-6">
        <Heading
          level="h2"
          className={clx(
            "flex flex-row text-3xl-regular gap-x-2 items-baseline",
            {
              "opacity-50 pointer-events-none select-none":
                !isOpen && cart.shipping_methods?.length === 0,
            }
          )}
        >
          Teslimat
          {!isOpen && (cart.shipping_methods?.length ?? 0) > 0 && (
            <CircleCheck size={16} />
          )}
        </Heading>
        {!isOpen &&
          cart?.shipping_address &&
          cart?.billing_address &&
          cart?.email && (
            <Text>
              <button
                onClick={handleEdit}
                className="text-ui-fg-interactive hover:text-ui-fg-interactive-hover"
                data-testid="edit-delivery-button"
              >
                Düzenle
              </button>
            </Text>
          )}
      </div>
      {isOpen ? (
        <>
          <div className="grid">
            <div className="flex flex-col">
              <span className="font-medium txt-medium text-ui-fg-base">
                Kargo Yöntemi
              </span>
              <span className="mb-4 text-ui-fg-muted txt-medium">
                Siparişiniz nasıl teslim edilsin?
              </span>
            </div>
            <div className="mb-4 empty:hidden">
              <DeliveryQuoteNotice quote={shippingQuote} context="checkout" />
            </div>
            <div data-testid="delivery-options-container">
              <div className="pb-8 md:pt-0 pt-2">
                {hasPickupOptions && (
                  <RadioGroup
                    value={showPickupOptions}
                    onChange={(_value) => {
                      const id = _pickupMethods.find(
                        (option) => !option.insufficient_inventory
                      )?.id

                      if (id) {
                        handleSetShippingMethod(id, "pickup")
                      }
                    }}
                  >
                    <Radio
                      value={PICKUP_OPTION_ON}
                      data-testid="delivery-option-radio"
                      className={clx(
                        "flex items-center justify-between text-small-regular cursor-pointer py-4 border rounded-rounded px-8 mb-2 hover:shadow-borders-interactive-with-active",
                        {
                          "border-ui-border-interactive":
                            showPickupOptions === PICKUP_OPTION_ON,
                        }
                      )}
                    >
                      <div className="flex items-center gap-x-4">
                        <RadioMark
                          checked={showPickupOptions === PICKUP_OPTION_ON}
                        />
                        <span className="text-base-regular">
                          Siparişinizi mağazadan alın
                        </span>
                      </div>
                      <span className="justify-self-end text-ui-fg-base">
                        -
                      </span>
                    </Radio>
                  </RadioGroup>
                )}
                {!blocked && !_shippingMethods?.length && !hasPickupOptions && (
                  <Text className="txt-medium text-ui-fg-muted py-4">
                    Bu adres için uygun bir kargo yöntemi bulunamadı. Lütfen
                    teslimat adresinizi kontrol edin.
                  </Text>
                )}
                <RadioGroup
                  value={shippingMethodId}
                  onChange={(v) => {
                    if (v) {
                      return handleSetShippingMethod(v, "shipping")
                    }
                  }}
                >
                  {!blocked && _shippingMethods?.map((option) => {
                    const isDisabled =
                      option.price_type === "calculated" &&
                      !isLoadingPrices &&
                      typeof calculatedPricesMap[option.id] !== "number"

                    return (
                      <Radio
                        key={option.id}
                        value={option.id}
                        data-testid="delivery-option-radio"
                        disabled={isDisabled}
                        className={clx(
                          "flex items-center justify-between text-small-regular cursor-pointer py-4 border rounded-rounded px-8 mb-2 hover:shadow-borders-interactive-with-active",
                          {
                            "border-ui-border-interactive":
                              option.id === shippingMethodId,
                            "hover:shadow-brders-none cursor-not-allowed":
                              isDisabled,
                          }
                        )}
                      >
                        <div className="flex items-center gap-x-4">
                          <RadioMark
                            checked={option.id === shippingMethodId}
                          />
                          <div className="flex flex-col">
                            <span className="text-base-semi font-semibold text-ui-fg-base">
                              {label.title}
                            </span>
                            <span className="text-xs text-ui-fg-muted">
                              {label.subtitle}
                            </span>
                          </div>
                        </div>
                        <span className="justify-self-end text-ui-fg-base">
                          {option.price_type === "flat" ? (
                            convertToLocale({
                              amount: option.amount!,
                              currency_code: cart?.currency_code,
                            })
                          ) : calculatedPricesMap[option.id] ? (
                            convertToLocale({
                              amount: calculatedPricesMap[option.id],
                              currency_code: cart?.currency_code,
                            })
                          ) : isLoadingPrices ? (
                            <Loader2 size={16} className="animate-spin" />
                          ) : (
                            "-"
                          )}
                        </span>
                      </Radio>
                    )
                  })}
                </RadioGroup>
                {!blocked && sellerGroups.length > 0 && (
                  <ul
                    className="mt-2 flex flex-col gap-y-1 text-xs text-ui-fg-subtle"
                    data-testid="seller-delivery-lines"
                  >
                    {sellerGroups.map((g, i) => (
                      <li key={g.seller_id ?? i} className="flex justify-between gap-x-3">
                        <span>
                          {deliveryLineLabel(g)}
                          {g.seller_name && ` · ${g.seller_name}`}
                          {!!g.lead_days && (
                            <span className="text-ui-fg-muted"> · tahmini teslim {g.lead_days} gün</span>
                          )}
                        </span>
                        <span>
                          {g.free || g.fee === 0
                            ? "Ücretsiz"
                            : convertToLocale({ amount: g.fee, currency_code: cart?.currency_code })}
                        </span>
                      </li>
                    ))}
                    {!allSeller && (
                      <li className="text-ui-fg-muted">
                        Seçeneğin ücreti kargo ve mağaza teslimatının toplamıdır.
                      </li>
                    )}
                  </ul>
                )}
              </div>
            </div>
          </div>

          {showPickupOptions === PICKUP_OPTION_ON && (
            <div className="grid">
              <div className="flex flex-col">
                <span className="font-medium txt-medium text-ui-fg-base">
                  Mağaza
                </span>
                <span className="mb-4 text-ui-fg-muted txt-medium">
                  Yakınınızdaki bir mağaza seçin
                </span>
              </div>
              <div data-testid="delivery-options-container">
                <div className="pb-8 md:pt-0 pt-2">
                  <RadioGroup
                    value={shippingMethodId}
                    onChange={(v) => {
                      if (v) {
                        return handleSetShippingMethod(v, "pickup")
                      }
                    }}
                  >
                    {_pickupMethods?.map((option) => {
                      return (
                        <Radio
                          key={option.id}
                          value={option.id}
                          disabled={option.insufficient_inventory}
                          data-testid="delivery-option-radio"
                          className={clx(
                            "flex items-center justify-between text-small-regular cursor-pointer py-4 border rounded-rounded px-8 mb-2 hover:shadow-borders-interactive-with-active",
                            {
                              "border-ui-border-interactive":
                                option.id === shippingMethodId,
                              "hover:shadow-brders-none cursor-not-allowed":
                                option.insufficient_inventory,
                            }
                          )}
                        >
                          <div className="flex items-start gap-x-4">
                            <RadioMark
                              checked={option.id === shippingMethodId}
                            />
                            <div className="flex flex-col">
                              <span className="text-base-regular">
                                {option.name}
                              </span>
                              <span className="text-base-regular text-ui-fg-muted">
                                {formatAddress(
                                  option.service_zone?.fulfillment_set?.location
                                    ?.address as StoreAddress
                                )}
                              </span>
                            </div>
                          </div>
                          <span className="justify-self-end text-ui-fg-base">
                            {convertToLocale({
                              amount: option.amount!,
                              currency_code: cart?.currency_code,
                            })}
                          </span>
                        </Radio>
                      )
                    })}
                  </RadioGroup>
                </div>
              </div>
            </div>
          )}

          <div>
            <ErrorMessage
              error={error}
              data-testid="delivery-option-error-message"
            />
            <Button
              size="large"
              className="mt"
              onClick={handleSubmit}
              isLoading={isLoading}
              disabled={!cart.shipping_methods?.[0] || blocked}
              data-testid="submit-delivery-option-button"
            >
              Ödemeye devam et
            </Button>
          </div>
        </>
      ) : (
        <div>
          {blocked && cart?.shipping_address?.address_1 && (
            <div className="mb-4">
              <DeliveryQuoteNotice quote={shippingQuote} context="checkout" />
            </div>
          )}
          <div className="text-small-regular">
            {cart && !blocked && (cart.shipping_methods?.length ?? 0) > 0 && (
              <div className="flex flex-col w-1/3">
                <Text className="txt-medium-plus text-ui-fg-base mb-1">
                  Yöntem
                </Text>
                <Text className="txt-medium text-ui-fg-subtle">
                  {label.short}{" "}
                  {convertToLocale({
                    amount: cart.shipping_methods!.at(-1)!.amount!,
                    currency_code: cart?.currency_code,
                  })}
                </Text>
              </div>
            )}
          </div>
        </div>
      )}
      <Divider className="mt-8" />
    </div>
  )
}

export default Shipping
