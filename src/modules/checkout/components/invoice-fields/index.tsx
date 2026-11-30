"use client"

import React, { useCallback, useState } from "react"

import { Heading } from "@modules/common/components/ui"
import Input from "@modules/common/components/input"
import { ValidatedInput } from "@modules/common/components/validated-input"
import { type InvoiceInfo, type InvoiceType, stripTaxId, tcknError, vknError } from "@lib/util/tax-id"

/**
 * Ödeme adımının "Fatura bilgileri" bloğu: fatura adresi teslimat adresiyle
 * aynı olsa da her zaman sorulur. Bireysel: TCKN isteğe bağlı (girilirse
 * sağlaması denetlenir). Kurumsal: firma unvanı, vergi dairesi ve VKN zorunlu.
 * Alanlar formla invoice.* adıyla gider; sunucu (setAddresses) aynı
 * doğrulamayı yapıp fatura adresinin metadata'sına yazar.
 */
export default function InvoiceFields({ initial }: { initial?: InvoiceInfo | null }) {
  const [type, setType] = useState<InvoiceType>(initial?.invoice_type ?? "individual")
  const [tckn, setTckn] = useState(initial?.tckn ?? "")
  const [companyTitle, setCompanyTitle] = useState(initial?.company_title ?? "")
  const [taxOffice, setTaxOffice] = useState(initial?.tax_office ?? "")
  const [vkn, setVkn] = useState(initial?.vkn ?? "")

  const validateTckn = useCallback((v: string) => tcknError(v), [])
  const validateVkn = useCallback((v: string) => vknError(v), [])

  const choice = (value: InvoiceType, label: string) => (
    <button
      type="button"
      role="radio"
      aria-checked={type === value}
      onClick={() => setType(value)}
      data-testid={`invoice-type-${value}`}
      className={`flex-1 py-2.5 px-4 border rounded-md text-sm font-semibold transition-all duration-200 ${
        type === value
          ? "bg-brand-50 border-brand-500 text-brand-700"
          : "bg-white border-ui-border-base text-ui-fg-subtle hover:bg-ui-bg-field-hover"
      }`}
    >
      {label}
    </button>
  )

  return (
    <div className="flex flex-col gap-y-4" data-testid="invoice-fields">
      <Heading level="h2" className="text-3xl-regular pt-8">
        Fatura bilgileri
      </Heading>
      <input type="hidden" name="invoice.type" value={type} />
      <div className="flex gap-x-4" role="radiogroup" aria-label="Fatura tipi">
        {choice("individual", "Bireysel")}
        {choice("corporate", "Kurumsal")}
      </div>

      {type === "individual" ? (
        <div className="flex flex-col gap-y-1">
          <ValidatedInput
            label="T.C. Kimlik Numarası (isteğe bağlı)"
            name="invoice.tckn"
            inputMode="numeric"
            autoComplete="off"
            maxLength={11}
            value={tckn}
            onChange={(e) => setTckn(stripTaxId(e.target.value).slice(0, 11))}
            validate={validateTckn}
            data-testid="invoice-tckn-input"
          />
          <p className="text-xs text-ui-fg-muted">
            Yasal sınırın üzerindeki tutarlarda fatura için T.C. kimlik numarası istenebilir. Girmezseniz
            faturanız adınıza düzenlenir.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 small:grid-cols-2 gap-4">
          <div className="small:col-span-2">
            <Input
              label="Firma unvanı"
              name="invoice.company_title"
              autoComplete="organization"
              value={companyTitle}
              onChange={(e) => setCompanyTitle(e.target.value)}
              required
              data-testid="invoice-company-title-input"
            />
          </div>
          <Input
            label="Vergi dairesi"
            name="invoice.tax_office"
            value={taxOffice}
            onChange={(e) => setTaxOffice(e.target.value)}
            required
            data-testid="invoice-tax-office-input"
          />
          <ValidatedInput
            label="Vergi Kimlik Numarası (VKN)"
            name="invoice.vkn"
            inputMode="numeric"
            autoComplete="off"
            maxLength={10}
            value={vkn}
            onChange={(e) => setVkn(stripTaxId(e.target.value).slice(0, 10))}
            validate={validateVkn}
            required
            data-testid="invoice-vkn-input"
          />
        </div>
      )}
    </div>
  )
}
