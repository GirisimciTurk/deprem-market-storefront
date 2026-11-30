import { clx } from "@modules/common/components/ui"
import LocalizedClientLink from "@modules/common/components/localized-client-link"

/**
 * Kişisel veri toplayan her açık formun altındaki KVKK aydınlatma satırı.
 * Aydınlatma (KVKK md. 10) onay değildir: kutucuk gerektirmez, yalnız metne
 * ulaşılabilir olmalıdır. Bağlantı yeni sekmede açılır ki form verisi kaybolmasın.
 */
export default function KvkkNotice({ className }: { className?: string }) {
  return (
    <p className={clx("text-xs leading-relaxed text-ui-fg-subtle", className)} data-testid="kvkk-notice">
      Kişisel verileriniz{" "}
      <LocalizedClientLink
        href="/kvkk"
        target="_blank"
        rel="noopener noreferrer"
        className="font-medium text-brand-600 underline hover:text-brand-700"
      >
        KVKK Aydınlatma Metni
      </LocalizedClientLink>{" "}
      kapsamında işlenir.
    </p>
  )
}
