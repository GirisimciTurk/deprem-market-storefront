"use client"

import { isManual } from "@lib/constants"
import { openIyzicoPayment, placeOrder } from "@lib/data/cart"
import { StoreCart } from "types/store"
import type { AcceptedHashes } from "@lib/util/agreements"
import { Button } from "@modules/common/components/ui"
import React, { useState } from "react"
import ErrorMessage from "../error-message"

type PaymentButtonProps = {
  cart: StoreCart
  "data-testid": string
  disabled?: boolean
  /** Gösterilen ve onaylanan belgelerin özetleri; ödeme açılmadan önce kaydedilir. */
  accepted?: AcceptedHashes | null
  /** Sepet gösterildikten sonra değişti (409): belgeler yeniden okunup gösterilmeli. */
  onAgreementsChanged?: (message: string) => void
}

const PaymentButton: React.FC<PaymentButtonProps> = ({
  cart,
  "data-testid": dataTestId,
  disabled = false,
  accepted = null,
  onAgreementsChanged,
}) => {
  const notReady =
    !cart ||
    !cart.shipping_address ||
    !cart.billing_address ||
    !cart.email ||
    (cart.shipping_methods?.length ?? 0) < 1

  const paymentSession = cart.payment_collection?.payment_sessions?.[0]

  switch (true) {
    case isManual(paymentSession?.provider_id):
      return (
        <ManualTestPaymentButton
          notReady={notReady || disabled}
          accepted={accepted}
          onAgreementsChanged={onAgreementsChanged}
          data-testid={dataTestId}
        />
      )
    case paymentSession?.provider_id === "iyzico":
      return (
        <IyzicoPaymentButton
          notReady={notReady || disabled}
          cart={cart}
          accepted={accepted}
          onAgreementsChanged={onAgreementsChanged}
          data-testid={dataTestId}
        />
      )
    default:
      return <Button disabled>Ödeme yöntemi seçin</Button>
  }
}

/**
 * iyzico ile ödeme: önce gösterilen belgelerin kabulü kaydedilir, sonra
 * gobit'te iyzico oturumu açılır ve tarayıcı iyzico'nun ödeme sayfasına tam
 * sayfa yönlenir (kart, taksit seçenekleri ve 3D Secure orada). iyzico
 * ödemeyi gobit'e bildirir; gobit tarayıcıyı /odeme/sonuc'a gönderir, o sayfa
 * siparişi bulup onay sayfasına gider (gobit ADR 0438).
 */
const IyzicoPaymentButton = ({
  notReady,
  accepted,
  onAgreementsChanged,
  "data-testid": dataTestId,
}: {
  cart: StoreCart
  notReady: boolean
  accepted: AcceptedHashes | null
  onAgreementsChanged?: (message: string) => void
  "data-testid": string
}) => {
  const [submitting, setSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const handleSubmit = async () => {
    setSubmitting(true)
    setErrorMessage(null)
    try {
      const json = await openIyzicoPayment(accepted ?? undefined)
      if (json.agreements_changed && onAgreementsChanged) {
        // Belgeler yeniden gösterilir; mesaj inceleme adımında yazılır.
        setSubmitting(false)
        onAgreementsChanged(json.error || "")
        return
      }
      if (!json.payment_page_url) {
        throw new Error(json.error || "Ödeme sayfası açılamadı. Lütfen tekrar deneyin.")
      }
      // Yönlenene kadar düğme "yükleniyor" kalır (çift tıklama yeni oturum açmasın).
      window.location.assign(json.payment_page_url)
    } catch (err) {
      setErrorMessage((err instanceof Error && err.message) || "Bir hata oluştu. Lütfen tekrar deneyin.")
      setSubmitting(false)
    }
  }

  return (
    <>
      <Button
        onClick={handleSubmit}
        disabled={notReady}
        isLoading={submitting}
        size="large"
        className="w-full"
        data-testid={dataTestId}
      >
        Ödemeye geç (iyzico)
      </Button>
      <p className="text-small-regular text-ui-fg-subtle" data-testid="iyzico-payment-note">
        Kart bilgilerinizi iyzico&apos;nun güvenli ödeme sayfasında girersiniz; taksit seçenekleri ve 3D Secure
        doğrulaması orada gösterilir.
      </p>
      <ErrorMessage error={errorMessage} data-testid="iyzico-payment-error-message" />
    </>
  )
}

const ManualTestPaymentButton = ({
  notReady,
  accepted,
  onAgreementsChanged,
}: {
  notReady: boolean
  accepted: AcceptedHashes | null
  onAgreementsChanged?: (message: string) => void
  "data-testid"?: string
}) => {
  const [submitting, setSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const onPaymentCompleted = async () => {
    await placeOrder(accepted ?? undefined)
      .then((failed) => {
        if (!failed) return
        if (failed.agreements_changed && onAgreementsChanged) onAgreementsChanged(failed.error)
        else setErrorMessage(failed.error)
      })
      .catch((err) => {
        setErrorMessage(err.message)
      })
      .finally(() => {
        setSubmitting(false)
      })
  }

  const handlePayment = () => {
    setSubmitting(true)

    onPaymentCompleted()
  }

  return (
    <>
      <Button
        disabled={notReady}
        isLoading={submitting}
        onClick={handlePayment}
        size="large"
        data-testid="submit-order-button"
      >
        Siparişi Tamamla
      </Button>
      <ErrorMessage
        error={errorMessage}
        data-testid="manual-payment-error-message"
      />
    </>
  )
}

export default PaymentButton
