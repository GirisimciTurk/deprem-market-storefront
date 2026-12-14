"use client"

import { useActionState } from "react"
import Input from "@modules/common/components/input"
import { useSearchParams } from "next/navigation"
import { LOGIN_VIEW } from "@modules/account/templates/login-template"
import ErrorMessage from "@modules/checkout/components/error-message"
import { SubmitButton } from "@modules/checkout/components/submit-button"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import { signup } from "@lib/data/customer"
import KvkkNotice from "@modules/common/components/kvkk-notice"

type Props = {
  setCurrentView: (view: LOGIN_VIEW) => void
}

const Register = ({ setCurrentView }: Props) => {
  const [message, formAction] = useActionState(signup as (state: string | null, formData: FormData) => Promise<string | null>, null as string | null)
  const redirectTo = useSearchParams().get("redirect")

  return (
    <div
      className="max-w-sm flex flex-col items-center"
      data-testid="register-page"
    >
      <h1 className="text-large-semi uppercase mb-6">
        depremtek.com Üyesi Olun
      </h1>
      <p className="text-center text-base-regular text-ui-fg-base mb-4">
        depremtek.com üye profilinizi oluşturun, siparişlerinizi kolayca takip edin.
      </p>
      <form className="w-full flex flex-col" action={formAction}>
        {/* Kullanıcı "giriş yapın" uyarısından geldiyse hedefi taşı: sunucu
            eylemi doğrulayıp (safeInternalPath) giriş sonrası oraya döner. */}
        {redirectTo && (
          <input type="hidden" name="redirect" value={redirectTo} />
        )}

        <div className="flex flex-col w-full gap-y-2">
          <Input
            label="Ad"
            name="first_name"
            required
            autoComplete="given-name"
            data-testid="first-name-input"
          />
          <Input
            label="Soyad"
            name="last_name"
            required
            autoComplete="family-name"
            data-testid="last-name-input"
          />
          <Input
            label="E-posta"
            name="email"
            required
            type="email"
            autoComplete="email"
            data-testid="email-input"
          />
          <Input
            label="Telefon"
            name="phone"
            type="tel"
            autoComplete="tel"
            data-testid="phone-input"
          />
          <Input
            label="Şifre"
            name="password"
            required
            type="password"
            autoComplete="new-password"
            data-testid="password-input"
          />
        </div>
        <ErrorMessage error={message} data-testid="register-error" />
        <span className="text-center text-ui-fg-base text-small-regular mt-6">
          Hesap oluşturarak, depremtek.com{" "}
          <LocalizedClientLink
            href="/sozlesmeler/uyelik-sozlesmesi"
            className="underline"
          >
            Üyelik Sözleşmesi ve Kullanım Koşullarını
          </LocalizedClientLink>
          ,{" "}
          <LocalizedClientLink
            href="/gizlilik-ve-guvenlik"
            className="underline"
          >
            Gizlilik ve Güvenlik Politikasını
          </LocalizedClientLink>{" "}
          ve{" "}
          <LocalizedClientLink
            href="/cerez-politikasi"
            className="underline"
          >
            Çerez Politikasını
          </LocalizedClientLink>{" "}
          kabul etmiş olursunuz.
        </span>
        <KvkkNotice className="text-center mt-2" />
        <SubmitButton className="w-full mt-6" data-testid="register-button">
          Üye Ol
        </SubmitButton>
      </form>
      <span className="text-center text-ui-fg-base text-small-regular mt-6">
        Zaten üye misiniz?{" "}
        <button
          onClick={() => setCurrentView(LOGIN_VIEW.SIGN_IN)}
          className="underline"
        >
          Giriş yapın
        </button>
        .
      </span>
    </div>
  )
}

export default Register
