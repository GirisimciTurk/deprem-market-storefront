"use client"

import React from "react"
import { CONSENT_OPEN_EVENT } from "@lib/util/cookie-consent"

export default function CookieConsentTrigger() {
  const handleClick = (e: React.MouseEvent) => {
    e.preventDefault()
    // Open the cookie settings popup
    window.dispatchEvent(new CustomEvent(CONSENT_OPEN_EVENT))
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      className="text-left hover:text-ui-fg-base transition-colors duration-150"
    >
      Çerez Tercihleri
    </button>
  )
}
