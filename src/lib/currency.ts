export type CurrencyCode = 'BYN' | 'USD' | 'EUR' | 'RUB' | 'PLN' | 'CNY'

export interface CurrencyMeta {
  code: CurrencyCode
  symbol: string
  shortName: string
  label: string
}

export interface CurrencyRatesData {
  date: string
  rates: Record<CurrencyCode, number>
  isFallback: boolean
}

export const CURRENCY_COOKIE = '3df_currency'

export const CURRENCIES: CurrencyMeta[] = [
  { code: 'BYN', symbol: 'Br', shortName: 'Бел. рубль', label: 'BYN — Белорусский рубль' },
  { code: 'USD', symbol: '$', shortName: 'Доллар США', label: 'USD — Доллар США' },
  { code: 'EUR', symbol: '€', shortName: 'Евро', label: 'EUR — Евро' },
  { code: 'RUB', symbol: '₽', shortName: 'Рос. рубль', label: 'RUB — Российский рубль' },
  { code: 'PLN', symbol: 'zł', shortName: 'Злотый', label: 'PLN — Польский злотый' },
  { code: 'CNY', symbol: '¥', shortName: 'Юань', label: 'CNY — Китайский юань' },
]

export const DEFAULT_RATES: Record<CurrencyCode, number> = {
  BYN: 1,
  USD: 3.3,
  EUR: 3.5,
  RUB: 0.034,
  PLN: 0.82,
  CNY: 0.45,
}

export const FALLBACK_RATES_DATA: CurrencyRatesData = {
  date: '',
  rates: { ...DEFAULT_RATES },
  isFallback: true,
}

export function isValidCurrency(val: unknown): val is CurrencyCode {
  return (
    val === 'BYN' ||
    val === 'USD' ||
    val === 'EUR' ||
    val === 'RUB' ||
    val === 'PLN' ||
    val === 'CNY'
  )
}

export function convertCurrency(
  amount: number,
  fromCurrency: string,
  toCurrency: CurrencyCode,
  rates: Record<CurrencyCode, number> = DEFAULT_RATES
): number {
  const safeRates = rates ?? DEFAULT_RATES
  const upper = fromCurrency.toUpperCase()
  const from: CurrencyCode = isValidCurrency(upper) ? upper : 'BYN'
  if (from === toCurrency) return Math.round(amount * 100) / 100

  const rateFrom = safeRates[from] > 0 ? safeRates[from] : DEFAULT_RATES[from]
  const rateTo = safeRates[toCurrency] > 0 ? safeRates[toCurrency] : DEFAULT_RATES[toCurrency]

  const inByn = amount * rateFrom
  const converted = inByn / rateTo

  if (toCurrency === 'RUB' && converted >= 100) {
    return Math.round(converted)
  }
  return Math.round(converted * 100) / 100
}

export function formatMoney(amount: number, currency: CurrencyCode): string {
  const meta = CURRENCIES.find((c) => c.code === currency) ?? CURRENCIES[0]
  const hasDecimals = currency !== 'RUB' && Math.abs(amount - Math.round(amount)) > 0.001

  const formatted = amount.toLocaleString('ru-RU', {
    minimumFractionDigits: hasDecimals ? 2 : 0,
    maximumFractionDigits: currency === 'RUB' && amount >= 100 ? 0 : 2,
  })

  if (currency === 'USD') return `$${formatted}`
  return `${formatted} ${meta.symbol}`
}
