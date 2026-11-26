"use client"

import { useEffect, useRef, useState } from "react"
import { Check, ChevronDown, Coins, X } from "lucide-react"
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
  compact = false,
}: {
  initialCurrency?: CurrencyCode
  initialRates?: CurrencyRatesData
  compact?: boolean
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
    if (code === "BYN") return "Базовая"
    if (code === "RUB") return `100 ₽ = ${((safeRates.RUB ?? DEFAULT_RATES.RUB) * 100).toFixed(2)} Br`
    return `1 = ${(safeRates[code] ?? DEFAULT_RATES[code]).toFixed(2)} Br`
  }

  return (
    <div ref={ref} className="relative inline-block shrink-0">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label="Выбрать валюту"
        className={`inline-flex items-center gap-2 border border-[#E8DCC8] hover:border-[#2C2416] bg-white/90 hover:bg-white rounded-full shadow-sm transition-all touch-manipulation ${
          compact ? "min-h-[36px] pl-1.5 pr-3 py-1" : "min-h-[40px] pl-2 pr-3.5 py-1.5"
        }`}
      >
        <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-[#F4EFEA] text-[#C17B5C] text-xs font-semibold font-mono">
          {currentMeta.symbol}
        </span>
        <span className="font-mono font-semibold text-xs text-[#2C2416] tracking-wide">
          {currentMeta.code}
        </span>
        <ChevronDown
          className={`w-3.5 h-3.5 text-[#8C7E72] transition-transform duration-200 ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {open && (
        <>
          {/* Затемнение на мобильных для bottom-sheet */}
          <div
            onClick={() => setOpen(false)}
            className="fixed inset-0 bg-black/25 backdrop-blur-[2px] z-40 sm:hidden"
            aria-hidden="true"
          />

          {/* На телефоне — bottom sheet, на ПК — выпадающая карточка */}
          <div className="fixed inset-x-3 bottom-3 z-50 sm:inset-auto sm:absolute sm:right-0 sm:mt-2 sm:w-80 bg-white border border-[#E8DCC8] rounded-2xl shadow-2xl p-4 space-y-3">
            <div className="flex items-center justify-between border-b border-[#E8DCC8]/60 pb-2.5">
              <div className="flex items-center gap-2">
                <Coins className="w-4 h-4 text-[#C17B5C]" />
                <span className="text-xs uppercase tracking-wider font-mono text-[#2C2416] font-semibold">
                  Валюта расчёта
                </span>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Закрыть"
                className="sm:hidden p-1.5 -mr-1 rounded-lg text-[#8C7E72] hover:bg-[#FAF7F2]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {CURRENCIES.map((c) => {
                const active = c.code === currency
                return (
                  <button
                    key={c.code}
                    type="button"
                    onClick={() => applyCurrency(c.code)}
                    className={`p-3 rounded-xl border text-left transition-all touch-manipulation flex flex-col justify-between gap-1.5 min-h-[68px] ${
                      active
                        ? "bg-[#2C2416] text-[#FAF7F2] border-[#2C2416] shadow-sm"
                        : "bg-[#FAF7F2]/60 hover:bg-[#FAF7F2] text-[#2C2416] border-[#E8DCC8]/80 hover:border-[#C17B5C]"
                    }`}
                  >
                    <div className="flex items-center justify-between w-full">
                      <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold">
                        <span
                          className={`inline-flex items-center justify-center w-5 h-5 rounded-full text-[11px] ${
                            active
                              ? "bg-[#C17B5C] text-[#FAF7F2]"
                              : "bg-white text-[#C17B5C] border border-[#E8DCC8]"
                          }`}
                        >
                          {c.symbol}
                        </span>
                        {c.code}
                      </span>
                      {active && <Check className="w-3.5 h-3.5 text-[#C17B5C]" />}
                    </div>

                    <div>
                      <div
                        className={`text-[11px] font-medium leading-tight ${
                          active ? "text-[#FAF7F2]/90" : "text-[#2C2416]"
                        }`}
                      >
                        {c.shortName}
                      </div>
                      <div
                        className={`text-[10px] font-mono mt-0.5 ${
                          active ? "text-[#E8DCC8]/80" : "text-[#8C7E72]"
                        }`}
                      >
                        {formatRateRow(c.code)}
                      </div>
                    </div>
                  </button>
                )
              })}
            </div>

            <div className="pt-2 border-t border-[#E8DCC8]/60 flex items-center justify-between text-[11px] font-mono text-[#8C7E72]">
              <span>Актуальный курс</span>
              <span>{ratesData.date || new Date().toLocaleDateString("ru-RU")}</span>
            </div>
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
          ({formatMoney(inByn, "BYN")})
        </span>
      )}
    </span>
  )
}
