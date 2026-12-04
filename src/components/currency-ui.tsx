"use client"

import { useEffect, useRef, useState } from "react"
import { Check, ChevronDown, X } from "lucide-react"
import {
  getCurrencyPreference,
  getExchangeRates,
  saveCurrencyPreference,
} from "@/actions/currency"
import {
  CURRENCIES,
  DEFAULT_RATES,
  FALLBACK_RATES_DATA,
  convertCurrency,
  formatMoney,
  type CurrencyCode,
  type CurrencyRatesData,
} from "@/lib/currency"

export const CURRENCY_EVENT = "3df:currency"

export interface CurrencyEventDetail {
  currency: CurrencyCode
  ratesData: CurrencyRatesData
}

export function CurrencySwitcher({
  initialCurrency,
  initialRates,
}: {
  initialCurrency?: CurrencyCode
  initialRates?: CurrencyRatesData
}) {
  const [currency, setCurrency] = useState<CurrencyCode>(initialCurrency ?? "BYN")
  const [ratesData, setRatesData] = useState<CurrencyRatesData>(
    initialRates ?? FALLBACK_RATES_DATA
  )
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (initialCurrency) setCurrency(initialCurrency)
  }, [initialCurrency])

  useEffect(() => {
    if (initialRates) {
      setRatesData(initialRates)
      return
    }
    Promise.all([getCurrencyPreference(), getExchangeRates()])
      .then(([cur, rates]) => {
        setCurrency(cur)
        setRatesData(rates)
      })
      .catch(() => undefined)
  }, [initialRates])

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false)
    }
    const handleSync = (e: Event) => {
      const detail = (e as CustomEvent<CurrencyEventDetail>).detail
      if (detail) {
        setCurrency(detail.currency)
        setRatesData(detail.ratesData)
      }
    }

    document.addEventListener("mousedown", handleOutside)
    document.addEventListener("keydown", handleKey)
    window.addEventListener(CURRENCY_EVENT, handleSync)
    return () => {
      document.removeEventListener("mousedown", handleOutside)
      document.removeEventListener("keydown", handleKey)
      window.removeEventListener(CURRENCY_EVENT, handleSync)
    }
  }, [])

  const applyCurrency = async (nextCurrency: CurrencyCode) => {
    setCurrency(nextCurrency)
    setOpen(false)

    window.dispatchEvent(
      new CustomEvent<CurrencyEventDetail>(CURRENCY_EVENT, {
        detail: { currency: nextCurrency, ratesData },
      })
    )

    await saveCurrencyPreference(nextCurrency)
  }

  const safeRates = ratesData?.rates ?? DEFAULT_RATES
  const currentMeta = CURRENCIES.find((c) => c.code === currency) ?? CURRENCIES[0]

  const formatRateRow = (code: CurrencyCode) => {
    if (code === "BYN") return "Основная"
    if (code === "RUB") return `100 ₽ ≈ ${((safeRates.RUB ?? DEFAULT_RATES.RUB) * 100).toFixed(2)} Br`
    return `1 ≈ ${(safeRates[code] ?? DEFAULT_RATES[code]).toFixed(2)} Br`
  }

  return (
    <div ref={ref} className="relative inline-flex items-center shrink-0">
      {/* Незаметная компактная кнопка прямо возле цены */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label="Сменить валюту отображения"
        title="Валюта отображения (BYN — основная, остальные для справки)"
        className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md text-[11px] font-mono text-[#8C7E72] hover:text-[#2C2416] bg-[#F4EFEA]/70 hover:bg-[#E8DCC8]/60 border border-transparent hover:border-[#E8DCC8] transition-colors touch-manipulation"
      >
        <span>{currentMeta.code}</span>
        <ChevronDown
          className={`w-3 h-3 transition-transform duration-150 ${open ? "rotate-180" : ""}`}
        />
      </button>

      {open && (
        <>
          <div
            onClick={() => setOpen(false)}
            className="fixed inset-0 bg-black/25 backdrop-blur-[2px] z-40 sm:hidden"
            aria-hidden="true"
          />

          <div className="fixed inset-x-3 bottom-3 z-50 sm:inset-auto sm:absolute sm:left-0 sm:top-full sm:mt-2 sm:w-72 bg-white border border-[#E8DCC8] rounded-2xl shadow-2xl p-3.5 space-y-3 text-left">
            <div className="flex items-center justify-between border-b border-[#E8DCC8]/60 pb-2">
              <span className="text-[11px] uppercase tracking-wider font-mono text-[#6B5D4F] font-semibold">
                Валюта
              </span>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Закрыть"
                className="sm:hidden p-1 -mr-1 rounded-lg text-[#8C7E72] hover:bg-[#FAF7F2]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              {CURRENCIES.map((c) => {
                const active = c.code === currency
                return (
                  <button
                    key={c.code}
                    type="button"
                    onClick={() => applyCurrency(c.code)}
                    className={`p-2.5 rounded-xl border text-left transition-all touch-manipulation flex flex-col justify-between gap-1 ${
                      active
                        ? "bg-[#2C2416] text-[#FAF7F2] border-[#2C2416]"
                        : "bg-[#FAF7F2]/60 hover:bg-[#FAF7F2] text-[#2C2416] border-[#E8DCC8]/80 hover:border-[#C17B5C]"
                    }`}
                  >
                    <div className="flex items-center justify-between w-full font-mono text-xs font-semibold">
                      <span>
                        {c.code} ({c.symbol})
                      </span>
                      {active && <Check className="w-3 h-3 text-[#C17B5C]" />}
                    </div>
                    <div
                      className={`text-[10px] font-mono ${
                        active ? "text-[#E8DCC8]/80" : "text-[#8C7E72]"
                      }`}
                    >
                      {formatRateRow(c.code)}
                    </div>
                  </button>
                )
              })}
            </div>

            <p className="pt-2 border-t border-[#E8DCC8]/60 text-[10px] leading-snug text-[#8C7E72]">
              Основная валюта расчёта — <b>BYN</b>. Другие валюты приведены{" "}
              <b>только для справки</b> (курс от {ratesData.date || new Date().toLocaleDateString("ru-RU")}).
            </p>
          </div>
        </>
      )}
    </div>
  )
}

export function PriceValue({
  amount,
  fromCurrency = "BYN",
  initialCurrency,
  initialRates,
  className = "",
  showBynNote = false,
}: {
  amount: number
  fromCurrency?: string
  initialCurrency?: CurrencyCode
  initialRates?: CurrencyRatesData
  className?: string
  showBynNote?: boolean
}) {
  const [currency, setCurrency] = useState<CurrencyCode>(initialCurrency ?? "BYN")
  const [ratesData, setRatesData] = useState<CurrencyRatesData>(
    initialRates ?? FALLBACK_RATES_DATA
  )

  useEffect(() => {
    if (initialCurrency) setCurrency(initialCurrency)
  }, [initialCurrency])

  useEffect(() => {
    if (initialRates) setRatesData(initialRates)
  }, [initialRates])

  useEffect(() => {
    const handleSync = (e: Event) => {
      const detail = (e as CustomEvent<CurrencyEventDetail>).detail
      if (detail) {
        setCurrency(detail.currency)
        setRatesData(detail.ratesData)
      }
    }
    window.addEventListener(CURRENCY_EVENT, handleSync)
    return () => window.removeEventListener(CURRENCY_EVENT, handleSync)
  }, [])

  const safeRates = ratesData?.rates ?? DEFAULT_RATES
  const converted = convertCurrency(amount, fromCurrency, currency, safeRates)
  const inByn = convertCurrency(amount, fromCurrency, "BYN", safeRates)

  return (
    <span className={className}>
      {formatMoney(converted, currency)}
      {showBynNote && currency !== "BYN" && (
        <span className="ml-1.5 text-[11px] font-mono font-normal text-[#8C7E72]">
          (справочно · {formatMoney(inByn, "BYN")})
        </span>
      )}
    </span>
  )
}
