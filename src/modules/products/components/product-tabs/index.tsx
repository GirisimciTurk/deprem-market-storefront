"use client"

import Back from "@modules/common/icons/back"
import FastDelivery from "@modules/common/icons/fast-delivery"
import Refresh from "@modules/common/icons/refresh"

import Accordion from "./accordion"
import { StoreProduct } from "types/store"

type ProductTabsProps = {
  product: StoreProduct
}

type Spec = { key: string; name: string; value: string }

const ProductTabs = ({ product }: ProductTabsProps) => {
  const specs = ((product.metadata as Record<string, unknown> | null)?.specs as Spec[] | undefined) ?? []

  const tabs = [
    // Kategori bazlı özellikler varsa en üstte "Özellikler" sekmesi.
    ...(specs.length > 0
      ? [{ label: "Özellikler", component: <SpecsTab specs={specs} /> }]
      : []),
    {
      label: "Ürün Bilgileri",
      component: <ProductInfoTab product={product} />,
    },
    {
      label: "Kargo & İade",
      component: <ShippingInfoTab />,
    },
  ]

  return (
    <div className="w-full">
      <Accordion type="multiple">
        {tabs.map((tab, i) => (
          <Accordion.Item
            key={i}
            title={tab.label}
            headingSize="medium"
            value={tab.label}
          >
            {tab.component}
          </Accordion.Item>
        ))}
      </Accordion>
    </div>
  )
}

const SpecsTab = ({ specs }: { specs: Spec[] }) => {
  return (
    <div className="text-small-regular py-8">
      <dl className="grid grid-cols-1 small:grid-cols-2 gap-x-12">
        {specs.map((s) => (
          <div
            key={s.key}
            className="flex justify-between gap-x-4 py-2.5 border-b border-ui-border-base"
          >
            <dt className="text-ui-fg-subtle">{s.name}</dt>
            <dd className="font-medium text-right">{s.value}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}

const ProductInfoTab = ({ product }: ProductTabsProps) => {
  const meta = (product.metadata as Record<string, unknown> | null) ?? {}
  const deliveryDays = meta.delivery_days
  return (
    <div className="text-small-regular py-8">
      <div className="grid grid-cols-2 gap-x-8">
        <div className="flex flex-col gap-y-4">
          {product.subtitle && (
            <div>
              <span className="font-semibold">Marka</span>
              <p>{product.subtitle}</p>
            </div>
          )}
          <div>
            <span className="font-semibold">Malzeme</span>
            <p>{product.material ? product.material : "-"}</p>
          </div>
          <div>
            <span className="font-semibold">Üretim Ülkesi</span>
            <p>{product.origin_country ? product.origin_country : "-"}</p>
          </div>
          <div>
            <span className="font-semibold">Tür</span>
            <p>{product.type ? product.type.value : "-"}</p>
          </div>
        </div>
        <div className="flex flex-col gap-y-4">
          <div>
            <span className="font-semibold">Ağırlık</span>
            <p>{product.weight ? `${product.weight} g` : "-"}</p>
          </div>
          <div>
            <span className="font-semibold">Boyutlar</span>
            <p>
              {product.length && product.width && product.height
                ? `${product.length}U x ${product.width}G x ${product.height}Y`
                : "-"}
            </p>
          </div>
          {deliveryDays != null && (
            <div>
              <span className="font-semibold">Kargoya Veriliş</span>
              <p>{`${deliveryDays} gün içinde`}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

// Yasal metinlerle (Teslimat ve İade, Mesafeli Satış Sözleşmesi) aynı kural:
// cayma hakkı ürünün kullanılmamış/ambalajının açılmamış olmasına bağlı değildir;
// istisnalar Mesafeli Sözleşmeler Yönetmeliği md. 15'tedir.
const ShippingInfoTab = () => {
  return (
    <div className="text-small-regular py-8">
      <div className="grid grid-cols-1 gap-y-8">
        <div className="flex items-start gap-x-2">
          <FastDelivery />
          <div>
            <span className="font-semibold">Teslimat</span>
            <p className="max-w-sm">
              Siparişiniz satıcı tarafından hazırlanıp kargoya verilir ya da
              mağazanın kendi aracıyla teslim edilir; satıcının belirttiği süre
              bu sayfada gösterilir. Kargo veya teslimat ücreti, kampanya yoksa
              ödeme öncesinde sepette gösterilir. Kargo takip bilgisi e-postayla
              iletilir.
            </p>
          </div>
        </div>
        <div className="flex items-start gap-x-2">
          <Back />
          <div>
            <span className="font-semibold">Cayma Hakkı</span>
            <p className="max-w-sm">
              Ürünü teslim aldığınız tarihten itibaren 14 gün içinde herhangi
              bir gerekçe göstermeden cayma hakkınızı kullanabilirsiniz. Ürünü
              bildirimden itibaren 14 gün içinde geri gönderirsiniz; satıcının
              belirttiği anlaşmalı kargo ile iade ücretsizdir. Bedel, cayma
              bildiriminin satıcıya ulaşmasından itibaren en geç 14 gün içinde
              kartınıza iade edilir. Olağan kullanım iadeye engel değildir;
              olağan kullanımı aşan değer kaybı talep edilebilir.
            </p>
            <p className="max-w-sm mt-2 text-ui-fg-subtle">
              Teslimattan sonra koruyucu ambalajı açılmış hijyen ürünleri ve
              kişiye özel hazırlanan ürünler gibi Mesafeli Sözleşmeler
              Yönetmeliği md. 15&apos;teki istisnalarda cayma hakkı kullanılamaz.
            </p>
          </div>
        </div>
        <div className="flex items-start gap-x-2">
          <Refresh />
          <div>
            <span className="font-semibold">Ayıplı Ürün</span>
            <p className="max-w-sm">
              Ürün ayıplı çıkarsa 6502 sayılı Tüketicinin Korunması Hakkında
              Kanun kapsamındaki seçimlik haklarınızı (değişim, onarım, bedel
              iadesi veya indirim) kullanabilirsiniz; kargo masrafı satıcıya
              aittir.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

export default ProductTabs
