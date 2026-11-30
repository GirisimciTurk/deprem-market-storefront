"use client"

import { Heading, clx } from "@modules/common/components/ui"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import AgreementBody from "@modules/common/components/agreement-body"
import PaymentButton from "../payment-button"
import { useRouter, useSearchParams } from "next/navigation"
import { StoreCart } from "types/store"
import { useCallback, useEffect, useRef, useState } from "react"
import { getCartAgreements } from "@lib/data/agreements"
import {
  AGREEMENTS_CHANGED_MESSAGE,
  AGREEMENTS_LOAD_FAILED_MESSAGE,
  acceptedHashesOf,
  agreementsCartKey,
  hasEveryAgreement,
  type Agreement,
} from "@lib/util/agreements"

const Review = ({
  cart,
  deliveryBlocked = false,
}: {
  cart: StoreCart
  /** Mağaza teslimatı sepetin iline gitmiyor (ya da adres yok): ödeme yapılamaz. */
  deliveryBlocked?: boolean
}) => {
  const searchParams = useSearchParams()
  const router = useRouter()

  const isOpen = searchParams.get("step") === "review"

  const paidByGiftcard = !!(
    (cart as unknown as Record<string, unknown>)?.gift_cards && ((cart as unknown as Record<string, unknown>)?.gift_cards as unknown[])?.length > 0 && cart?.total === 0
  )

  const previousStepsCompleted =
    !deliveryBlocked &&
    cart.shipping_address &&
    (cart.shipping_methods?.length ?? 0) > 0 &&
    (cart.payment_collection || paidByGiftcard)

  const ready = !!(isOpen && previousStepsCompleted)

  // Belgeler sepetin şimdiki hâline göre düzenlenir (satırlar, teslimat,
  // toplam, adresler): sepet değişince yeniden okunur ve onay kaldırılır.
  const cartKey = agreementsCartKey(cart)
  const [docs, setDocs] = useState<Agreement[] | null>(null)
  const [docsKey, setDocsKey] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [agreed, setAgreed] = useState(false)
  const [reload, setReload] = useState(0)
  const shownKey = useRef<string | null>(null)

  useEffect(() => {
    if (!ready) return
    let cancelled = false
    // Önceki metin başka bir sepet hâline göreydi: onay kalkar, kullanıcıya söylenir.
    if (shownKey.current !== null && shownKey.current !== cartKey) setNotice(AGREEMENTS_CHANGED_MESSAGE)
    setAgreed(false)
    setLoading(true)
    setLoadError(null)
    getCartAgreements()
      .then((res) => {
        if (cancelled) return
        if (res.error !== undefined || !hasEveryAgreement(acceptedHashesOf(res.agreements))) {
          setDocs(null)
          setLoadError(res.error ?? AGREEMENTS_LOAD_FAILED_MESSAGE)
          return
        }
        setDocs(res.agreements)
        setDocsKey(cartKey)
        shownKey.current = cartKey
      })
      .catch(() => {
        if (!cancelled) setLoadError(AGREEMENTS_LOAD_FAILED_MESSAGE)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [ready, cartKey, reload])

  // Gösterilen metin bu sepet hâline göre mi: değilse (yeniden okunuyor) onay
  // ve ödeme kapalı; eski özetler gönderilmez.
  const current = !!docs && docsKey === cartKey && !loading
  const accepted = current ? acceptedHashesOf(docs!) : null
  const canPay = current && agreed && hasEveryAgreement(accepted)

  // Ödeme açılırken sunucu sepetin değiştiğini söyledi (409): belgeler yeniden
  // okunur, onay kalkar, sepet (sayfa) tazelenir.
  const onAgreementsChanged = useCallback(
    (message: string) => {
      setNotice(message || AGREEMENTS_CHANGED_MESSAGE)
      setAgreed(false)
      setDocsKey(null)
      setReload((n) => n + 1)
      router.refresh()
    },
    [router]
  )

  const ordered = docs
    ? [...docs].sort((a, b) => (a.kind === "pre_information" ? -1 : b.kind === "pre_information" ? 1 : 0))
    : []

  return (
    <div className="bg-white">
      <div className="flex flex-row items-center justify-between mb-6">
        <Heading
          level="h2"
          className={clx(
            "flex flex-row text-3xl-regular gap-x-2 items-baseline",
            {
              "opacity-50 pointer-events-none select-none": !isOpen,
            }
          )}
        >
          İnceleme
        </Heading>
      </div>
      {ready && (
        <div className="flex flex-col gap-y-4">
          {notice && (
            <div
              role="alert"
              data-testid="agreements-changed-notice"
              className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900"
            >
              {notice}
            </div>
          )}

          {loading && !current && (
            <p className="text-small-regular text-ui-fg-subtle" data-testid="agreements-loading">
              Ön Bilgilendirme Formu ve Mesafeli Satış Sözleşmesi hazırlanıyor…
            </p>
          )}

          {loadError && !loading && (
            <div
              role="alert"
              data-testid="agreements-load-error"
              className="flex flex-col gap-2 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-900"
            >
              <p>{loadError}</p>
              <button
                type="button"
                onClick={() => setReload((n) => n + 1)}
                className="self-start font-semibold underline"
              >
                Yeniden dene
              </button>
            </div>
          )}

          {current &&
            ordered.map((doc) => (
              <details
                key={doc.kind}
                open={doc.kind === "pre_information"}
                className="group rounded-lg border border-ui-border-base bg-ui-bg-subtle"
                data-testid={`agreement-${doc.kind}`}
              >
                <summary className="cursor-pointer select-none px-4 py-3 text-small-regular font-semibold text-ui-fg-base">
                  {doc.title}
                  <span className="ml-2 font-normal text-ui-fg-subtle group-open:hidden">(okumak için açın)</span>
                </summary>
                <div className="px-4 pb-4">
                  <AgreementBody body={doc.body} />
                </div>
              </details>
            ))}

          <div className="flex items-start gap-x-3 w-full p-4 bg-ui-bg-subtle rounded-lg border border-ui-border-base">
            <input
              type="checkbox"
              id="agree-terms"
              checked={agreed && current}
              disabled={!current}
              onChange={(e) => {
                setAgreed(e.target.checked)
                if (e.target.checked) setNotice(null)
              }}
              className="mt-1 h-4 w-4 rounded border-ui-border-base text-brand-600 focus:ring-brand-500 cursor-pointer disabled:cursor-not-allowed"
              data-testid="agree-terms-checkbox"
            />
            <label htmlFor="agree-terms" className="text-small-regular text-ui-fg-subtle cursor-pointer select-none">
              Ön Bilgilendirme Formu'nu ve Mesafeli Satış Sözleşmesi'ni okudum, onaylıyorum.
            </label>
          </div>

          <p className="text-small-regular text-ui-fg-subtle" data-testid="kvkk-notice">
            Kişisel verileriniz{" "}
            <LocalizedClientLink
              href="/kvkk"
              target="_blank"
              className="text-brand-600 hover:underline font-semibold"
            >
              KVKK Aydınlatma Metni
            </LocalizedClientLink>{" "}
            kapsamında işlenir.
          </p>

          <PaymentButton
            cart={cart}
            disabled={!canPay}
            accepted={accepted}
            onAgreementsChanged={onAgreementsChanged}
            data-testid="submit-order-button"
          />
        </div>
      )}
    </div>
  )
}

export default Review
