"use client"

import React, { useCallback, useEffect, useImperativeHandle, useRef, useState } from "react"

import Input from "@modules/common/components/input"
import { PHONE_REQUIRED, phoneError } from "@lib/util/phone"

type InputProps = React.ComponentProps<typeof Input>

/**
 * Kendi doğrulama işleviyle alan: hata metni tarayıcının özel geçerlilik
 * iletisine (setCustomValidity) yazılır, form gönderimi durur ve alanın altında
 * Türkçe gösterilir (alan bir kez terk edildikten sonra). Denetimli (value) ve
 * denetimsiz (defaultValue) kullanılabilir. Sunucu aynı doğrulamayı yine yapar.
 */
export const ValidatedInput = React.forwardRef<
  HTMLInputElement,
  InputProps & { validate: (value: string) => string | null }
>(({ validate, onChange, onBlur, ...props }, ref) => {
  const inner = useRef<HTMLInputElement>(null)
  useImperativeHandle(ref, () => inner.current!)
  const [touched, setTouched] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const check = useCallback(() => {
    const el = inner.current
    if (!el) return
    const e = validate(el.value)
    el.setCustomValidity(e ?? "")
    setError(e)
  }, [validate])

  // Denetimli değer dışarıdan değişince (kayıtlı adres seçimi) yeniden denetle.
  useEffect(check, [check, props.value])

  return (
    <div className="flex flex-col w-full">
      <Input
        {...props}
        ref={inner}
        aria-invalid={touched && !!error}
        onChange={(e) => {
          onChange?.(e)
          check()
        }}
        onBlur={(e) => {
          setTouched(true)
          onBlur?.(e)
        }}
        onInvalid={() => setTouched(true)}
      />
      {touched && error && (
        <span className="text-ui-fg-error text-xs mt-1" role="alert">
          {error}
        </span>
      )}
    </div>
  )
})

ValidatedInput.displayName = "ValidatedInput"

/**
 * Türkiye telefonu alanı ("0555 123 45 67", "+90 5…", "5…"); zorunluysa boş
 * bırakılamaz. Sunucu numarayı "+90…" biçimine çevirir.
 */
export const PhoneInput = React.forwardRef<HTMLInputElement, InputProps>(({ required, ...props }, ref) => {
  const validate = useCallback(
    (v: string) => (v.trim() ? phoneError(v) : required ? PHONE_REQUIRED : null),
    [required]
  )

  return (
    <ValidatedInput
      type="tel"
      inputMode="tel"
      autoComplete="tel"
      {...props}
      required={required}
      ref={ref}
      validate={validate}
    />
  )
})

PhoneInput.displayName = "PhoneInput"

export default ValidatedInput
