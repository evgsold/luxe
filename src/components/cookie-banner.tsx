"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { Cookie } from "lucide-react"

export const COOKIE_CONSENT_KEY = "3df_cookie_consent"
export const COOKIE_CONSENT_EVENT = "3df:cookie-consent"

export type CookieConsentValue = "accepted" | "essential"

function readCookieConsent(): CookieConsentValue | null {
  if (typeof document === "undefined") return null
  const match = document.cookie
    .split("; ")
    .find((row) => row.startsWith(`${COOKIE_CONSENT_KEY}=`))
  if (!match) return null
  const val = match.split("=")[1]
  return val === "accepted" || val === "essential" ? val : null
}

function writeCookieConsent(value: CookieConsentValue) {
  const secureFlag = window.location.protocol === "https:" ? "; Secure" : ""
  document.cookie = `${COOKIE_CONSENT_KEY}=${value}; Path=/; Max-Age=${60 * 60 * 24 * 180}; SameSite=Lax${secureFlag}`
  window.dispatchEvent(new CustomEvent(COOKIE_CONSENT_EVENT, { detail: value }))
}

export default function CookieBanner({ privacyHref = "/privacy" }: { privacyHref?: string }) {
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    if (!readCookieConsent()) {
      setVisible(true)
    }

    const handleOpenSettings = () => setVisible(true)
    window.addEventListener("3df:open-cookie-settings", handleOpenSettings)
    return () => window.removeEventListener("3df:open-cookie-settings", handleOpenSettings)
  }, [])

  if (!visible) return null

  const choose = (val: CookieConsentValue) => {
    writeCookieConsent(val)
    setVisible(false)
  }

  return (
    <aside
      aria-label="Уведомление об использовании cookie"
      className="fixed bottom-3 inset-x-3 sm:inset-x-auto sm:right-5 sm:bottom-5 sm:max-w-md z-50 bg-white/95 backdrop-blur-md border border-[#E8DCC8] rounded-2xl shadow-2xl p-4 sm:p-5 space-y-3.5 text-[#2C2416]"
    >
      <div className="flex items-start gap-3">
        <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-[#FAF7F2] border border-[#E8DCC8] text-[#C17B5C] flex-shrink-0 mt-0.5">
          <Cookie className="w-4 h-4" />
        </span>
        <div className="text-xs leading-relaxed text-[#6B5D4F]">
          <p className="font-medium text-[#2C2416] mb-1">Использование файлов cookie</p>
          <p>
            Обязательные cookie обеспечивают работу сайта и выбор валюты. Аналитические cookie
            используются только с вашего согласия. Подробнее — в{" "}
            <Link href={`${privacyHref}#s7`} className="underline text-[#2C2416] hover:text-[#C17B5C]">
              Политике обработки ПД
            </Link>
            .
          </p>
        </div>
      </div>

      {/* Равнозначные кнопки согласно рекомендациям НЦЗПД РБ */}
      <div className="grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={() => choose("essential")}
          className="min-h-[42px] px-3 py-2 rounded-xl border border-[#2C2416] bg-white hover:bg-[#FAF7F2] text-[#2C2416] text-xs font-medium transition-colors touch-manipulation"
        >
          Только обязательные
        </button>
        <button
          type="button"
          onClick={() => choose("accepted")}
          className="min-h-[42px] px-3 py-2 rounded-xl border border-[#2C2416] bg-[#2C2416] hover:bg-[#C17B5C] hover:border-[#C17B5C] text-[#FAF7F2] text-xs font-medium transition-colors touch-manipulation"
        >
          Принять все
        </button>
      </div>
    </aside>
  )
}
