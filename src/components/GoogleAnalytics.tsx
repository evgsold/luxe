"use client"

import { useEffect, useState } from "react"
import Script from "next/script"
import { COOKIE_CONSENT_EVENT, COOKIE_CONSENT_KEY } from "@/components/cookie-banner"

export default function GoogleAnalytics({ gaId }: { gaId?: string }) {
  const measurementId = gaId || process.env.NEXT_PUBLIC_GA_ID
  const [hasConsent, setHasConsent] = useState(false)

  useEffect(() => {
    // 1. Проверяем сохранённое согласие в cookies
    const checkConsent = () => {
      if (typeof document === "undefined") return false
      const match = document.cookie
        .split("; ")
        .find((row) => row.startsWith(`${COOKIE_CONSENT_KEY}=`))
      return match ? match.split("=")[1] === "accepted" : false
    }

    setHasConsent(checkConsent())

    // 2. Слушаем мгновенный выбор в баннере cookie без перезагрузки страницы
    const handleConsentChange = (e: Event) => {
      const detail = (e as CustomEvent<string>).detail
      setHasConsent(detail === "accepted")
    }

    window.addEventListener(COOKIE_CONSENT_EVENT, handleConsentChange)
    return () => window.removeEventListener(COOKIE_CONSENT_EVENT, handleConsentChange)
  }, [])

  if (!measurementId || !hasConsent) {
    return null
  }

  return (
    <>
      <Script
        src={`https://www.googletagmanager.com/gtag/js?id=${measurementId}`}
        strategy="afterInteractive"
      />
      <Script id="google-analytics-init" strategy="afterInteractive">
        {`
          window.dataLayer = window.dataLayer || [];
          function gtag(){dataLayer.push(arguments);}
          gtag('js', new Date());
          gtag('config', '${measurementId}', {
            page_path: window.location.pathname,
            anonymize_ip: true
          });
        `}
      </Script>
    </>
  )
}