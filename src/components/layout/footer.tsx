"use client"

import Link from "next/link"
import { useParams } from "next/navigation"
import { Cookie, Mail, MapPin, Phone, ShieldCheck } from "lucide-react"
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
          {/* Колонка 1: Бренд и миссия */}
          <div className="md:col-span-4 space-y-3">
            <Link href={homeHref} className="text-xl font-light font-serif tracking-tight block">
              {LEGAL_INFO.brandName}
            </Link>
            <p className="text-[#6B5D4F] leading-relaxed max-w-sm">
              Авторское 3D-печатное освещение и предметы интерьера из экологичного биополимера.
              Локальное производство в Минске, доставка по всей Беларуси и в Россию.
            </p>
          </div>

          {/* Колонка 2: Навигация и сервис */}
          <div className="md:col-span-3 space-y-2.5">
            <span className="text-[10px] uppercase tracking-[0.2em] text-[#8C7E72] font-mono block mb-3 font-semibold">
              Разделы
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
                <Link href={trackHref} className="hover:text-[#C17B5C] transition-colors font-medium text-[#2C2416]">
                  Отследить заказ по коду →
                </Link>
              </li>
            </ul>
          </div>

          {/* Колонка 3: Документы и правовая информация */}
          <div className="md:col-span-5 space-y-2.5">
            <span className="text-[10px] uppercase tracking-[0.2em] text-[#8C7E72] font-mono block mb-3 font-semibold">
              Правовая информация (РБ)
            </span>
            <ul className="space-y-2 text-[#6B5D4F]">
              <li>
                <Link href={privacyHref} className="hover:text-[#C17B5C] transition-colors inline-flex items-center gap-1.5">
                  <span>Политика обработки персональных данных (Закон РБ № 99-З)</span>
                </Link>
              </li>
              <li>
                <Link href={offerHref} className="hover:text-[#C17B5C] transition-colors">
                  Публичная оферта и условия возврата (Закон РБ № 90-З)
                </Link>
              </li>
              <li>
                <button
                  type="button"
                  onClick={openCookieSettings}
                  className="hover:text-[#C17B5C] transition-colors inline-flex items-center gap-1.5 text-left"
                >
                  <span>Настройки файлов cookie</span>
                </button>
              </li>
            </ul>
          </div>
        </div>

        {/* Обязательный блок реквизитов субъекта торговли РБ */}
        <div className="pt-8 border-t border-[#E8DCC8]/70 grid grid-cols-1 md:grid-cols-12 gap-6 text-[11px] text-[#6B5D4F] leading-relaxed">
          <div className="md:col-span-7 space-y-1">
            <p className="text-[#2C2416] font-medium">
              {LEGAL_INFO.operatorName} · УНП {LEGAL_INFO.unp}
            </p>
            <p>{LEGAL_INFO.tradeRegistryInfo}</p>
            <p className="flex items-center gap-1.5 pt-0.5">
              <MapPin className="w-3 h-3 text-[#C17B5C] shrink-0" />
              <span>Шоурум и пункт самовывоза: {LEGAL_INFO.address} ({LEGAL_INFO.workHours})</span>
            </p>
          </div>

          <div className="md:col-span-5 flex flex-col md:items-end justify-between gap-2">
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