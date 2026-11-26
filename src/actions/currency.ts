'use server'

import { cookies } from 'next/headers'
import {
  CURRENCY_COOKIE,
  DEFAULT_RATES,
  isValidCurrency,
  type CurrencyCode,
  type CurrencyRatesData,
} from '@/lib/currency'

const CACHE_TTL_MS = 30 * 60 * 1000 // 30 минут

let cachedRates: { data: CurrencyRatesData; expiresAt: number } | null = null

interface BelarusbankBranch {
  USD_out?: string
  EUR_out?: string
  RUB_out?: string
  PLN_out?: string
  CNY_out?: string
}

async function fetchBelarusbankRates(): Promise<CurrencyRatesData> {
  const res = await fetch(
    'https://belarusbank.by/api/kursExchange?city=%D0%9C%D0%B8%D0%BD%D1%81%D0%BA',
    {
      cache: 'no-store',
      signal: AbortSignal.timeout(5000),
    }
  )

  if (!res.ok) throw new Error(`Exchange API status ${res.status}`)

  const branches = (await res.json()) as BelarusbankBranch[]
  const rates: Record<CurrencyCode, number> = { ...DEFAULT_RATES }

  const validBranch = branches.find(
    (b) => Number(b.USD_out) > 0 && Number(b.EUR_out) > 0 && Number(b.RUB_out) > 0
  )

  if (!validBranch) {
    throw new Error('Exchange API returned empty rates')
  }

  rates.USD = Number(validBranch.USD_out)
  rates.EUR = Number(validBranch.EUR_out)
  rates.RUB = Number(validBranch.RUB_out) / 100

  const cnyBranch = branches.find((b) => Number(b.CNY_out) > 0)
  if (cnyBranch) {
    rates.CNY = Number(cnyBranch.CNY_out) / 10
  }

  const plnBranch = branches.find((b) => Number(b.PLN_out) > 0)
  if (plnBranch) {
    const rawPln = Number(plnBranch.PLN_out)
    rates.PLN = rawPln > 3 ? rawPln / 10 : rawPln
  }

  return {
    date: new Date().toLocaleDateString('ru-RU'),
    rates,
    isFallback: false,
  }
}

export async function getExchangeRates(): Promise<CurrencyRatesData> {
  const now = Date.now()
  if (cachedRates && cachedRates.expiresAt > now) {
    return cachedRates.data
  }

  try {
    const fresh = await fetchBelarusbankRates()
    cachedRates = { data: fresh, expiresAt: now + CACHE_TTL_MS }
    return fresh
  } catch {
    if (cachedRates) return cachedRates.data
    return {
      date: new Date().toLocaleDateString('ru-RU'),
      rates: { ...DEFAULT_RATES },
      isFallback: true,
    }
  }
}

export async function getCurrencyPreference(): Promise<CurrencyCode> {
  const store = await cookies()
  const rawCur = store.get(CURRENCY_COOKIE)?.value
  return isValidCurrency(rawCur) ? rawCur : 'BYN'
}

export async function saveCurrencyPreference(currency: CurrencyCode): Promise<void> {
  if (!isValidCurrency(currency)) return
  const store = await cookies()
  store.set(CURRENCY_COOKIE, currency, {
    path: '/',
    sameSite: 'lax',
    maxAge: 60 * 60 * 24 * 90,
  })
}
