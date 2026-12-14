import LocalizedClientLink from "@modules/common/components/localized-client-link"

/**
 * Satıcı başvurularındaki ticari elektronik ileti izni. Sözleşme onayından
 * ayrı, isteğe bağlı ve varsayılan olarak işaretsizdir: işaretlenmemesi
 * başvuruyu etkilemez. İzin, satıcı panelindeki ayarlardan, her iletideki ret
 * bağlantısıyla ya da bilgi@depremtek.com'a yazılarak geri alınabilir.
 */
export default function MarketingConsent({
  checked,
  onChange,
  disabled,
}: {
  checked: boolean
  onChange: (v: boolean) => void
  disabled?: boolean
}) {
  return (
    <div className="border border-ui-border-base rounded-lg p-4" data-testid="marketing-consent">
      <label className="flex items-start gap-2 cursor-pointer">
        <input
          type="checkbox"
          name="marketing_consent"
          checked={checked}
          disabled={disabled}
          onChange={(e) => onChange(e.target.checked)}
          className="mt-0.5 h-4 w-4 accent-brand-600 shrink-0"
        />
        <span className="text-sm text-ui-fg-base">
          depremtek.com ve Girişimci Türk / Deprem Teknolojileri ekosistemindeki
          etkinlik, fuar, kampanya ve iş birliği duyuruları için bana e-posta,
          telefon ve WhatsApp ile ticari elektronik ileti gönderilmesine izin
          veriyorum. (İsteğe bağlı)
        </span>
      </label>
      <p className="text-xs text-ui-fg-subtle mt-2 pl-6">
        Ayrıntılar ve izni geri alma yolları:{" "}
        <LocalizedClientLink
          href="/sozlesmeler/satici-kvkk-aydinlatma-metni"
          target="_blank"
          rel="noopener noreferrer"
          className="font-medium text-brand-600 underline hover:text-brand-700"
        >
          Satıcı KVKK Aydınlatma Metni
        </LocalizedClientLink>
      </p>
    </div>
  )
}
