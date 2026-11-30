"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { Store } from "lucide-react"

import { confirmOrderDelivery, disputeOrderDelivery } from "@lib/data/delivery"
import {
  SHOPPER_DELIVERY_LABELS,
  formatDeliveryDeadline,
  shopperDeliveryState,
  type ShopperDelivery,
  type ShopperDeliveryState,
} from "@lib/util/delivery"
import { Button } from "@modules/common/components/ui"

// Mağaza teslimatlı alt siparişler (dtm /orders/{id}/deliveries): mağaza
// "teslim ettim" dediğinde müşteri onaylar ya da itiraz eder; süre içinde
// itiraz etmezse teslim alınmış sayılır. Kargoyla gidenler burada yok
// (onlar "Kargo Takibi"nde).

const NOTE_LIMIT = 1000

const STATE_STYLES: Record<ShopperDeliveryState, string> = {
  pending: "bg-amber-50 text-amber-700",
  shipped: "bg-blue-50 text-blue-700",
  claimed: "bg-green-50 text-green-700",
  disputed: "bg-red-50 text-red-700",
  delivered: "bg-green-100 text-green-700",
  canceled: "bg-gray-100 text-gray-600",
}

function DeliveryCard({
  orderId,
  delivery,
  onChange,
}: {
  orderId: string
  delivery: ShopperDelivery
  onChange: (list: ShopperDelivery[]) => void
}) {
  const router = useRouter()
  const state = shopperDeliveryState(delivery)
  const [disputing, setDisputing] = useState(false)
  const [note, setNote] = useState("")
  const [busy, setBusy] = useState<"confirm" | "dispute" | null>(null)
  const [error, setError] = useState<string | null>(null)

  const done = (res: { success: boolean; error: string | null; deliveries: ShopperDelivery[] | null }) => {
    if (!res.success) {
      setError(res.error || "İşlem tamamlanamadı, lütfen tekrar deneyin.")
      return
    }
    if (res.deliveries) onChange(res.deliveries)
    setDisputing(false)
    setNote("")
    router.refresh()
  }

  const confirm = async () => {
    setBusy("confirm")
    setError(null)
    done(await confirmOrderDelivery(orderId, delivery.id))
    setBusy(null)
  }

  const dispute = async () => {
    setBusy("dispute")
    setError(null)
    done(await disputeOrderDelivery(orderId, delivery.id, note))
    setBusy(null)
  }

  return (
    <div className="border border-gray-200 rounded-xl p-4 bg-white" data-testid="own-delivery">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-col">
          <span className="font-bold text-gray-900">{delivery.seller_name || "Mağaza"}</span>
          <span className="text-xs text-gray-500">
            Mağaza teslimatı{delivery.province ? ` · ${delivery.province}` : ""}
          </span>
        </div>
        <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${STATE_STYLES[state]}`}>
          {SHOPPER_DELIVERY_LABELS[state]}
        </span>
      </div>

      {state === "shipped" && (
        <p className="mt-3 text-sm text-gray-600">Mağaza siparişinizi kendi aracıyla yola çıkardı.</p>
      )}

      {state === "delivered" && <p className="mt-3 text-sm font-semibold text-green-700">Teslim alındı</p>}

      {state === "disputed" && (
        <p className="mt-3 text-sm font-semibold text-red-700">İtirazınız iletildi, ekibimiz inceliyor</p>
      )}

      {state === "claimed" && (
        <div className="mt-3 flex flex-col gap-3">
          <p className="text-sm font-semibold text-gray-900">Mağaza teslim ettiğini bildirdi</p>
          {!disputing && (
            <div className="flex flex-wrap gap-2">
              <Button
                size="small"
                onClick={confirm}
                disabled={busy !== null}
                data-testid="confirm-delivery-button"
              >
                {busy === "confirm" ? "Gönderiliyor…" : "Teslim aldım"}
              </Button>
              <Button
                size="small"
                variant="secondary"
                onClick={() => {
                  setError(null)
                  setDisputing(true)
                }}
                disabled={busy !== null}
                data-testid="dispute-delivery-button"
              >
                Teslim almadım
              </Button>
            </div>
          )}
          {disputing && (
            <div className="flex flex-col gap-2">
              <label htmlFor={`dispute-note-${delivery.id}`} className="text-sm text-gray-700">
                Ne oldu? Kısaca yazın, ekibimiz mağazayla görüşsün.
              </label>
              <textarea
                id={`dispute-note-${delivery.id}`}
                value={note}
                onChange={(e) => setNote(e.target.value.slice(0, NOTE_LIMIT))}
                maxLength={NOTE_LIMIT}
                rows={3}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
                placeholder="Örneğin: Ürün elime ulaşmadı."
                data-testid="dispute-note"
              />
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  size="small"
                  onClick={dispute}
                  disabled={busy !== null}
                  data-testid="submit-dispute-button"
                >
                  {busy === "dispute" ? "Gönderiliyor…" : "İtirazı gönder"}
                </Button>
                <Button
                  size="small"
                  variant="transparent"
                  onClick={() => setDisputing(false)}
                  disabled={busy !== null}
                >
                  Vazgeç
                </Button>
                <span className="ml-auto text-xs text-gray-400">
                  {note.length}/{NOTE_LIMIT}
                </span>
              </div>
            </div>
          )}
          {delivery.confirm_by && (
            <p className="text-xs text-gray-500">
              {formatDeliveryDeadline(delivery.confirm_by)} tarihine kadar itiraz etmezseniz teslim alınmış sayılır.
            </p>
          )}
        </div>
      )}

      {error && (
        <p className="mt-2 text-sm text-red-600" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}

export default function OwnDeliveries({
  orderId,
  deliveries: initial,
}: {
  orderId: string
  deliveries: ShopperDelivery[]
}) {
  const [deliveries, setDeliveries] = useState(initial)
  // Sayfa yenilenince (router.refresh) sunucunun taze listesi esas alınır.
  useEffect(() => setDeliveries(initial), [initial])

  if (!deliveries.length) return null

  return (
    <div className="flex flex-col gap-y-4" data-testid="own-deliveries">
      <h2 className="text-xl-semi flex items-center gap-2">
        <Store size={20} /> Mağaza Teslimatı
      </h2>
      <div className="flex flex-col gap-y-3">
        {deliveries.map((d) => (
          <DeliveryCard key={d.id} orderId={orderId} delivery={d} onChange={setDeliveries} />
        ))}
      </div>
    </div>
  )
}
