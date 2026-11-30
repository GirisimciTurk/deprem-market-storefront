import { Metadata } from "next"
import { redirect } from "next/navigation"
import { MarketerFunnelRow, retrieveMarketerFunnel, retrieveMarketerStatement } from "@lib/data/marketer"
import { getBaseURL } from "@lib/util/env"
import {
  FUNNEL_STEPS,
  buyerInviteText,
  buyerSourceLabel,
  dayLabel,
  istanbulMonth,
  kindLabel,
  monthLabel,
  nextStepHint,
  paymentMissing,
  pct,
  pendingWhen,
  sellerInviteText,
  stageLabel,
  stageStep,
  statementCsvHref,
  statementMonths,
  tierProgress,
} from "@lib/util/marketer"
import { convertToLocale } from "@lib/util/money"
import InviteLinks from "@modules/marketers/components/invite-links"
import MarketerPanelBar from "@modules/marketers/components/panel-bar"
import StatementDownload from "@modules/marketers/components/statement-download"

export const metadata: Metadata = {
  title: "Pazarlamacı Paneli",
  robots: { index: false, follow: false },
}

export const dynamic = "force-dynamic"

const money = (amount: number) => (amount < 0 ? "−" : "") + convertToLocale({ amount: Math.abs(amount), currency_code: "try" })

const card = "rounded-xl border border-ui-border-base bg-white p-4 small:p-5"
const heading = "text-sm font-extrabold uppercase tracking-wider text-ui-fg-base"
const muted = "text-sm text-ui-fg-muted"

/**
 * Pazarlamacının paneli (telefonda sahada kullanılır): özet ve kazanç türleri,
 * davet bağlantıları (kopyala, WhatsApp, QR), getirdiği mağazaların hunisi,
 * bekleyen kazançlar, ay kademesi ve primler, aylık tablo ve ekstre (Excel),
 * bağlı alıcılar ve ödemeler. Hak ediş platformun komisyonunun payıdır;
 * satıcının ödemesi olgunlaşınca kesinleşir (dtm marketers.go, pazarlamaci.go).
 */
export default async function MarketerPanelPage(props: { params: Promise<{ countryCode: string }> }) {
  const { countryCode } = await props.params
  const [data, funnel] = await Promise.all([
    retrieveMarketerStatement().catch(() => null),
    retrieveMarketerFunnel().catch(() => undefined),
  ])
  if (!data) redirect(`/${countryCode}/pazarlamaci/giris?redirect=${encodeURIComponent(`/${countryCode}/pazarlamaci`)}`)
  const { marketer: m, statement: st } = data
  const base = `${getBaseURL()}/${countryCode}`
  const sellerUrl = m.invite_url || `${base}/firma-ol?ref=${m.ref_code}`
  const buyerUrl = m.buyer_invite_url || `${base}/account?ref=${m.ref_code}`
  const program = st.program
  const progress = program ? tierProgress(program) : null
  const currentTier = progress ? program?.tiers.filter((t) => t.min_gmv <= progress.gmv).slice(-1)[0] : undefined
  const earnedBySeller = new Map(st.sellers.map((s) => [s.seller_id, s]))
  const pendingItems = st.pending_items ?? []
  const buyers = st.buyers ?? []
  const bonuses = st.bonuses ?? []
  const pickMonths = statementMonths(
    program?.current_month || istanbulMonth(),
    st.months.map((mo) => mo.month)
  )

  return (
    <div className="content-container max-w-5xl space-y-5 py-6 small:space-y-6 small:py-14">
      <MarketerPanelBar email={m.email} />

      <div className="border-b pb-4">
        <h1 className="text-2xl font-extrabold text-ui-fg-base">Pazarlamacı Paneli</h1>
        <p className="mt-1 max-w-2xl text-xs text-ui-fg-muted">
          Referans kodunuz <strong className="font-mono text-ui-fg-base">{m.ref_code}</strong>. Bağlantınızla gelen ya da
          başvurusuna kodunuzu yazan satıcı, başvurusu onaylanınca {m.link_months} ay size bağlanır; bu sürede platformun o
          satıcıdan aldığı komisyonun payı size yazılır.
        </p>
        {!m.active && (
          <p className="mt-2 rounded-lg bg-amber-50 p-3 text-xs font-semibold text-amber-800">
            Pazarlamacı yetkiniz kaldırıldı: kodunuz artık geçerli değil, yeni sipariş size yazılmaz. Kalan bakiyeniz
            ödenene kadar burada görünür.
          </p>
        )}
      </div>

      {/* Özet */}
      <section aria-labelledby="ozet" className="space-y-3">
        <h2 id="ozet" className="sr-only">
          Özet
        </h2>
        <div className="grid grid-cols-2 gap-3 small:grid-cols-4 small:gap-4">
          {(
            [
              ["Bekleyen", st.pending, "Satıcının ödemesi henüz olgunlaşmadı"],
              ["Kesinleşen", st.settled, "Ödenebilir hak ediş"],
              ["Ödenen", st.paid, "Size yapılan ödemeler"],
              ["Bakiye", st.balance, "Kesinleşen − ödenen"],
            ] as const
          ).map(([label, value, hint]) => (
            <div key={label} className={card}>
              <div className="text-xs font-bold uppercase tracking-wider text-ui-fg-muted">{label}</div>
              <div className={`mt-1 text-lg font-extrabold small:text-xl ${value < 0 ? "text-red-600" : "text-ui-fg-base"}`}>
                {money(value)}
              </div>
              <div className="mt-1 text-[11px] text-ui-fg-muted">{hint}</div>
            </div>
          ))}
        </div>
        <div className={card}>
          <h3 className="text-xs font-bold uppercase tracking-wider text-ui-fg-muted">Kazanç türleri (tüm zamanlar)</h3>
          <dl className="mt-2 grid grid-cols-2 gap-x-4 gap-y-2 small:grid-cols-4">
            {(
              [
                ["seller", st.seller_earned],
                ["buyer", st.buyer_earned],
                ["tier", st.tier_top_up],
                ["bonus", st.bonus],
              ] as const
            ).map(([kind, value]) => (
              <div key={kind}>
                <dt className="text-[11px] text-ui-fg-muted">{kindLabel(kind)}</dt>
                <dd className="text-sm font-bold text-ui-fg-base">{money(value ?? 0)}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-2 text-[11px] text-ui-fg-muted">İptal edilen siparişler hariç; bekleyen ve kesinleşen birlikte.</p>
        </div>
      </section>

      {/* Davet */}
      <section aria-labelledby="davet" className="space-y-3">
        <h2 id="davet" className={heading}>
          Davet
        </h2>
        <InviteLinks
          invites={[
            {
              title: "Satıcı davet bağlantısı",
              hint: "Mağaza açmak isteyen satıcılara gönderin; başvuru formunda kodunuz hazır gelir.",
              url: sellerUrl,
              message: sellerInviteText(sellerUrl),
              file: `depremtek-satici-davet-${m.ref_code}.png`,
            },
            {
              title: "Alıcı davet bağlantısı",
              hint: "Kurumsal müşterilere gönderin; üye olup alışveriş yaptıklarında size bağlanırlar.",
              url: buyerUrl,
              message: buyerInviteText(buyerUrl),
              file: `depremtek-alici-davet-${m.ref_code}.png`,
            },
          ]}
        />
      </section>

      {/* Mağazalarım */}
      <section aria-labelledby="magazalar" className={card}>
        <h2 id="magazalar" className={`${heading} mb-3`}>
          Mağazalarım{funnel ? ` (${funnel.length})` : ""}
        </h2>
        {funnel === undefined ? (
          <p className={muted}>Mağaza listesi şu an okunamadı. Lütfen sayfayı yenileyin.</p>
        ) : !funnel?.length ? (
          <p className={muted}>Henüz mağaza getirmediniz — satıcı davet bağlantınızı paylaşın.</p>
        ) : (
          <ul className="divide-y divide-ui-border-base">
            {funnel.map((f, i) => (
              <FunnelItem key={f.seller_id ?? f.application_id ?? i} row={f} earned={f.seller_id ? earnedBySeller.get(f.seller_id)?.earned : undefined} />
            ))}
          </ul>
        )}
      </section>

      {/* Bekleyen kazançlar */}
      <section aria-labelledby="bekleyen" className={card}>
        <h2 id="bekleyen" className={`${heading} mb-3`}>
          Bekleyen kazançlar
        </h2>
        {pendingItems.length === 0 ? (
          <p className={muted}>Bekleyen kazanç yok.</p>
        ) : (
          <ul className="divide-y divide-ui-border-base">
            {pendingItems.map((p, i) => (
              <li key={`${p.display_id}-${p.kind}-${i}`} className="flex items-start justify-between gap-3 py-2.5">
                <div className="min-w-0">
                  <div className="truncate text-sm">
                    <span className="font-mono text-xs text-ui-fg-muted">#{p.display_id}</span>{" "}
                    <strong>{p.seller_name}</strong>
                  </div>
                  <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ui-fg-muted">
                    <span className="rounded bg-ui-bg-subtle px-1.5 py-0.5 font-semibold text-ui-fg-subtle">
                      {kindLabel(p.kind)}
                    </span>
                    <span>{pendingWhen(p)}</span>
                  </div>
                </div>
                <strong className={`shrink-0 text-sm ${p.earned < 0 ? "text-red-600" : ""}`}>{money(p.earned)}</strong>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Kademe */}
      {program && progress && (
        <section aria-labelledby="kademe" className={card}>
          <h2 id="kademe" className={`${heading} mb-3`}>
            Kademe
          </h2>
          <dl className="grid grid-cols-2 gap-3 text-sm">
            <div>
              <dt className="text-[11px] text-ui-fg-muted">{monthLabel(program.current_month)} satış hacmi</dt>
              <dd className="font-bold">{money(progress.gmv)}</dd>
            </div>
            <div>
              <dt className="text-[11px] text-ui-fg-muted">Geçerli kademe</dt>
              <dd className="font-bold">{progress.rateBps > 0 ? `${pct(progress.rateBps)} pay` : "Henüz kademe yok"}</dd>
            </div>
          </dl>
          {progress.top ? (
            <p className="mt-3 rounded-lg bg-green-50 p-3 text-xs font-semibold text-green-800">En üst kademedesiniz.</p>
          ) : (
            <div className="mt-3">
              <div
                className="h-3 w-full overflow-hidden rounded-full bg-gray-200"
                role="progressbar"
                aria-label="Sonraki kademeye ilerleme"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(progress.ratio * 100)}
              >
                <div className="h-full rounded-full bg-brand-600" style={{ width: `${progress.ratio * 100}%` }} />
              </div>
              <p className="mt-1.5 text-xs text-ui-fg-muted">
                Sonraki kademe {pct(progress.next.rate_bps)}: eşik {money(progress.next.min_gmv)}, kalan{" "}
                <strong className="text-ui-fg-base">{money(progress.remaining)}</strong>
              </p>
            </div>
          )}
          <ul className="mt-3 flex flex-wrap gap-2 text-[11px]">
            {program.tiers.map((t) => (
              <li
                key={t.min_gmv}
                className={`rounded-full border px-2 py-0.5 ${
                  t === currentTier
                    ? "border-brand-600 bg-brand-50 font-bold text-brand-700"
                    : "border-ui-border-base text-ui-fg-muted"
                }`}
              >
                {money(t.min_gmv)} ve üzeri → {pct(t.rate_bps)}
              </li>
            ))}
          </ul>
          <p className="mt-2 text-[11px] text-ui-fg-muted">
            Ay içinde getirdiğiniz mağazaların satış hacmi kademeyi belirler. Kademe payı ile siparişin yazıldığı pay
            arasındaki fark, ayın siparişlerine “kademe farkı” olarak eklenir.
          </p>
        </section>
      )}

      {/* Primler */}
      {((program?.activation_bonus ?? 0) > 0 || bonuses.length > 0) && (
        <section aria-labelledby="primler" className={card}>
          <h2 id="primler" className={`${heading} mb-3`}>
            Primler
          </h2>
          {program && program.activation_bonus > 0 && (
            <p className="text-sm text-ui-fg-subtle">
              Mağaza {money(program.activation_threshold)} kesinleşmiş satışa ulaşınca {money(program.activation_bonus)} prim
              (mağaza başına bir kez).
            </p>
          )}
          {bonuses.length === 0 ? (
            <p className={`${muted} mt-2`}>Henüz prim kazanılmadı.</p>
          ) : (
            <ul className="mt-2 divide-y divide-ui-border-base">
              {bonuses.map((b) => (
                <li key={`${b.seller_id}-${b.kind}`} className="flex items-baseline justify-between gap-2 py-2.5 text-sm">
                  <span className="min-w-0">
                    <strong>{b.seller_name}</strong>{" "}
                    <span className="text-xs text-ui-fg-muted">· {dayLabel(b.earned_at)}</span>
                  </span>
                  <strong className="shrink-0">{money(b.amount)}</strong>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {/* Aylık tablo */}
      <section aria-labelledby="aylik" className={card}>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <h2 id="aylik" className={heading}>
            Aylık hak ediş
          </h2>
          <StatementDownload months={pickMonths} />
        </div>
        {st.months.length === 0 ? (
          <p className={muted}>Henüz sipariş yok.</p>
        ) : (
          <ul className="divide-y divide-ui-border-base">
            {st.months.map((mo) => (
              <li key={mo.month} className="py-3">
                <div className="flex items-baseline justify-between gap-2">
                  <strong className="text-sm">{monthLabel(mo.month)}</strong>
                  <strong className="text-sm">{money(mo.earned)}</strong>
                </div>
                <dl className="mt-1.5 grid grid-cols-2 gap-x-4 gap-y-1 text-xs small:grid-cols-4">
                  {(
                    [
                      ["Sipariş", String(mo.orders)],
                      ["Satış hacmi", money(mo.gmv ?? 0)],
                      [kindLabel("seller"), money(mo.seller_earned ?? 0)],
                      [kindLabel("buyer"), money(mo.buyer_earned ?? 0)],
                      [kindLabel("tier"), money(mo.tier_top_up ?? 0)],
                      [kindLabel("bonus"), money(mo.bonus ?? 0)],
                      ["Kazanılan", money(mo.earned)],
                      ["Kesinleşen", money(mo.settled)],
                    ] as const
                  ).map(([k, v]) => (
                    <div key={k} className="flex justify-between gap-2 small:block">
                      <dt className="text-ui-fg-muted">{k}</dt>
                      <dd className="font-semibold text-ui-fg-base">{v}</dd>
                    </div>
                  ))}
                </dl>
                <a
                  href={statementCsvHref(mo.month)}
                  download
                  className="mt-2 inline-block text-xs font-semibold text-brand-600 hover:underline"
                >
                  Ekstreyi indir (Excel)
                </a>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-3 text-[11px] text-ui-fg-muted">
          İade edilen siparişin komisyonu hak edişten düşer. Ödemeden sonra gelen iade bakiyeyi eksiye düşürebilir; fark
          sonraki ödemeden düşülür.
        </p>
      </section>

      {/* Alıcılarım */}
      <section aria-labelledby="alicilar" className={card}>
        <h2 id="alicilar" className={`${heading} mb-1`}>
          Alıcılarım ({buyers.length})
        </h2>
        {program && (
          <p className="mb-3 text-[11px] text-ui-fg-muted">
            Bağlı alıcının siparişlerinde platform komisyonundan {pct(program.buyer_rate_bps)} pay alırsınız; bağlantı{" "}
            {program.buyer_link_months} ay sürer.
          </p>
        )}
        {buyers.length === 0 ? (
          <p className={muted}>Henüz size bağlı alıcı yok — alıcı davet bağlantınızı paylaşın.</p>
        ) : (
          <ul className="divide-y divide-ui-border-base">
            {buyers.map((b, i) => (
              <li
                key={`${b.label}-${b.linked_at}-${i}`}
                className={`flex items-start justify-between gap-3 py-2.5 ${b.in_force ? "" : "opacity-60"}`}
              >
                <div className="min-w-0">
                  <div className="truncate text-sm font-semibold">{b.label}</div>
                  <div className="mt-0.5 flex flex-wrap gap-x-2 text-xs text-ui-fg-muted">
                    <span>{buyerSourceLabel(b.source)}</span>
                    <span>· {b.orders} sipariş</span>
                    <span>
                      · {b.in_force ? `${dayLabel(b.expires_at)} tarihine kadar` : `Süresi doldu (${dayLabel(b.expires_at)})`}
                    </span>
                  </div>
                </div>
                <strong className="shrink-0 text-sm">{money(b.earned)}</strong>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Ödemeler */}
      {st.payments.length > 0 && (
        <section aria-labelledby="odemeler" className={card}>
          <h2 id="odemeler" className={`${heading} mb-3`}>
            Ödemeler
          </h2>
          <ul className="divide-y divide-ui-border-base">
            {st.payments.map((p) => (
              <li key={p.id} className="flex flex-wrap justify-between gap-2 py-2.5 text-sm">
                <span>
                  {dayLabel(p.created_at)}
                  {p.note && <span className="text-xs text-ui-fg-muted"> · {p.note}</span>}
                </span>
                <strong>{money(p.amount)}</strong>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}

function FunnelItem({ row: f, earned }: { row: MarketerFunnelRow; earned?: number }) {
  const rejected = f.stage === "rejected"
  const step = stageStep(f.stage)
  const missing = paymentMissing(f.stage, f.payment_ready)
  const hint = nextStepHint(f.stage, f.payment_ready)

  return (
    <li className={`py-3 ${rejected ? "opacity-60" : ""}`}>
      <div className="flex items-start justify-between gap-2">
        <strong className="min-w-0 truncate text-sm">{f.name || "Adsız başvuru"}</strong>
        <span
          className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-bold ${
            rejected ? "bg-gray-100 text-gray-600" : "bg-brand-50 text-brand-700"
          }`}
        >
          {stageLabel(f.stage)}
        </span>
      </div>
      {!rejected && (
        <div className="mt-2" aria-label={`Adım ${step}/${FUNNEL_STEPS.length}: ${stageLabel(f.stage)}`}>
          <ol className="flex gap-1" aria-hidden>
            {FUNNEL_STEPS.map((s, i) => (
              <li
                key={s}
                title={stageLabel(s)}
                className={`h-1.5 flex-1 rounded-full ${
                  i < step ? (missing && s === "payment_ready" ? "bg-amber-400" : "bg-brand-600") : "bg-gray-200"
                }`}
              />
            ))}
          </ol>
          <div className="mt-1 text-[11px] text-ui-fg-muted">
            Adım {step}/{FUNNEL_STEPS.length}
          </div>
        </div>
      )}
      <div className="mt-1 flex flex-wrap gap-x-2 text-xs text-ui-fg-muted">
        <span>{f.products} ürün</span>
        <span>· son 30 gün {money(f.sales_30d)}</span>
        {f.linked_until ? (
          <span>· {dayLabel(f.linked_until)} tarihine kadar bağlı</span>
        ) : f.applied_at ? (
          <span>· başvuru {dayLabel(f.applied_at)}</span>
        ) : null}
        {earned !== undefined && <span>· kazancınız {money(earned)}</span>}
      </div>
      {hint && (
        <p
          className={`mt-1.5 text-xs ${
            missing ? "rounded-lg bg-amber-50 p-2 font-semibold text-amber-800" : "text-ui-fg-subtle"
          }`}
        >
          {hint}
        </p>
      )}
    </li>
  )
}
