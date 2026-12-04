"use client"

import Link from "next/link"
import { useParams } from "next/navigation"
import { Cookie, CreditCard, Instagram, Mail, MapPin, Phone, Send, ShieldCheck } from "lucide-react"
import PaymentLogos from "@/components/payment-logos"
import { LEGAL_INFO } from "@/lib/legal"

export default function SiteFooter() {
  const params = useParams()
  const rawLocale = Array.isArray(params?.locale) ? params.locale[0] : params?.locale
  const safeLocale = (typeof rawLocale === "string" ? rawLocale : "").replace(/[^a-zA-Z-]/g, "")

  const prefix = safeLocale ? `/${safeLocale}` : ""
  const homeHref = prefix || "/"
  const catalogHref = `${prefix}/catalog`
  const contactHref = `${prefix}/contact`
  const trackHref = `${prefix}/track`
  const paymentHref = `${prefix}/payment`
  const privacyHref = `${prefix}/privacy`
  const offerHref = `${prefix}/offer`

  const openCookieSettings = () => {
    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event("3df:open-cookie-settings"))
    }
  }

  return (
    <footer className="bg-[#F4EFEA] border-t border-[#E8DCC8] text-[#2C2416] text-xs font-sans">
      <div className="container mx-auto max-w-7xl px-4 sm:px-8 lg:px-16 py-12 sm:py-16 space-y-10">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 lg:gap-12 items-start">
          <div className="md:col-span-5 space-y-4">
            <Link href={homeHref} className="text-xl font-light font-serif tracking-tight block">
              {LEGAL_INFO.brandName}
            </Link>
            <p className="text-[#6B5D4F] leading-relaxed max-w-sm">
              Авторское 3D-печатное освещение и предметы интерьера. {LEGAL_INFO.orderSchedule}
            </p>
            <div className="flex flex-wrap gap-3 text-[11px] font-mono">
              <a
                href={LEGAL_INFO.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-[#2C2416] hover:text-[#C17B5C] underline"
              >
                <Instagram className="w-3.5 h-3.5 text-[#C17B5C]" />
                <span>@{LEGAL_INFO.instagramHandle}</span>
              </a>
              <a
                href={LEGAL_INFO.telegramChannelUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-[#2C2416] hover:text-[#C17B5C] underline"
              >
                <Send className="w-3.5 h-3.5 text-[#C17B5C]" />
                <span>Канал {LEGAL_INFO.telegramChannelLabel}</span>
              </a>
            </div>
            <div className="pt-1">
              <PaymentLogos compact />
            </div>
          </div>

          <div className="md:col-span-3 space-y-2.5">
            <span className="text-[10px] uppercase tracking-[0.2em] text-[#8C7E72] font-mono block mb-3 font-semibold">
              Покупателям
            </span>
            <ul className="space-y-2 text-[#6B5D4F]">
              <li>
                <Link href={catalogHref} className="hover:text-[#C17B5C] transition-colors">
                  Каталог светильников
                </Link>
              </li>
              <li>
                <Link href={contactHref} className="hover:text-[#C17B5C] transition-colors">
                  Оформить заказ / Свой дизайн
                </Link>
              </li>
              <li>
                <Link href={paymentHref} className="hover:text-[#C17B5C] transition-colors inline-flex items-center gap-1.5">
                  <CreditCard className="w-3.5 h-3.5 text-[#C17B5C]" />
                  <span>Оплата, доставка, возврат и чек</span>
                </Link>
              </li>
              <li>
                <Link href={trackHref} className="hover:text-[#C17B5C] transition-colors font-medium text-[#2C2416]">
                  Отследить заказ по коду →
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-4 space-y-2.5">
            <span className="text-[10px] uppercase tracking-[0.2em] text-[#8C7E72] font-mono block mb-3 font-semibold">
              Документы и безопасность
            </span>
            <ul className="space-y-2 text-[#6B5D4F]">
              <li>
                <Link href={offerHref} className="hover:text-[#C17B5C] transition-colors">
                  Публичная оферта (договор)
                </Link>
              </li>
              <li>
                <Link href={privacyHref} className="hover:text-[#C17B5C] transition-colors inline-flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#C17B5C]" />
                  <span>Политика обработки ПД (Закон РБ № 99-З)</span>
                </Link>
              </li>
              <li>
                <button
                  type="button"
                  onClick={openCookieSettings}
                  className="hover:text-[#C17B5C] transition-colors inline-flex items-center gap-1.5 text-left"
                >
                  <Cookie className="w-3.5 h-3.5 text-[#C17B5C]" />
                  <span>Настройки файлов cookie</span>
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-8 border-t border-[#E8DCC8]/70 grid grid-cols-1 md:grid-cols-12 gap-6 text-[11px] text-[#6B5D4F] leading-relaxed">
          <div className="md:col-span-8 space-y-1">
            <p className="text-[#2C2416] font-medium">
              {LEGAL_INFO.storeName} · {LEGAL_INFO.operatorName} · УНП {LEGAL_INFO.unp}
            </p>
            <p>{LEGAL_INFO.registrationInfo}</p>
            <p>{LEGAL_INFO.tradeRegistryInfo} · {LEGAL_INFO.licenseInfo}</p>
            <p>
              Юридический и почтовый адрес: {LEGAL_INFO.legalAddress}
            </p>
            <p className="flex items-center gap-1.5 pt-0.5">
              <MapPin className="w-3 h-3 text-[#C17B5C] shrink-0" />
              <span>Шоурум и самовывоз: {LEGAL_INFO.address} ({LEGAL_INFO.workHours})</span>
            </p>
          </div>

          <div className="md:col-span-4 flex flex-col md:items-end justify-between gap-2">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-xs">
              <a href={LEGAL_INFO.phoneHref} className="flex items-center gap-1 hover:text-[#C17B5C] text-[#2C2416]">
                <Phone className="w-3.5 h-3.5 text-[#C17B5C]" />
                <span>{LEGAL_INFO.phone}</span>
              </a>
              <a href={`mailto:${LEGAL_INFO.email}`} className="flex items-center gap-1 hover:text-[#C17B5C] text-[#2C2416]">
                <Mail className="w-3.5 h-3.5 text-[#C17B5C]" />
                <span>{LEGAL_INFO.email}</span>
              </a>
            </div>

            <p className="text-[#8C7E72] font-mono text-[10px]">
              © {new Date().getFullYear()} {LEGAL_INFO.brandName}. Все права защищены.
            </p>
          </div>
        </div>
      </div>
    </footer>
  )
}
