'use server'

import { getSupabasePublic } from '@/lib/supabase'

export interface CdekCity {
  code: number
  city: string
  region: string
}

export interface CdekPvz {
  code: string
  name: string
  address: string
  workTime: string
}

export interface CdekTariffOption {
  tariffCode: number
  tariffName: string
  deliveryMode: number
  deliverySum: number
  currency: string
  periodMin: number
  periodMax: number
}

export interface CdekCalcResponse {
  ok: boolean
  isEstimate: boolean
  resolvedCityCode: number | null
  resolvedCityName: string
  tariffs: CdekTariffOption[]
  pvzList: CdekPvz[]
  note?: string
  error?: string
}

const FALLBACK_RU_CITIES: CdekCity[] = [
  { code: 0, city: 'Москва', region: 'Москва' },
  { code: 0, city: 'Санкт-Петербург', region: 'Санкт-Петербург' },
  { code: 0, city: 'Казань', region: 'Татарстан' },
  { code: 0, city: 'Екатеринбург', region: 'Свердловская область' },
  { code: 0, city: 'Новосибирск', region: 'Новосибирская область' },
  { code: 0, city: 'Нижний Новгород', region: 'Нижегородская область' },
  { code: 0, city: 'Краснодар', region: 'Краснодарский край' },
  { code: 0, city: 'Самара', region: 'Самарская область' },
  { code: 0, city: 'Ростов-на-Дону', region: 'Ростовская область' },
  { code: 0, city: 'Воронеж', region: 'Воронежская область' },
  { code: 0, city: 'Уфа', region: 'Башкортостан' },
  { code: 0, city: 'Сочи', region: 'Краснодарский край' },
  { code: 0, city: 'Калининград', region: 'Калининградская область' },
]

interface TokenCache {
  token: string
  expiresAt: number
}

let cachedToken: TokenCache | null = null
let cachedMinskCode: number | null = null

function getCdekBaseUrl(): string {
  return process.env.CDEK_SANDBOX === 'true'
    ? 'https://api.edu.cdek.ru/v2'
    : 'https://api.cdek.ru/v2'
}

function hasCdekCredentials(): boolean {
  return Boolean(process.env.CDEK_CLIENT_ID?.trim() && process.env.CDEK_CLIENT_SECRET?.trim())
}

async function getCdekToken(): Promise<string> {
  const now = Date.now()
  if (cachedToken && cachedToken.expiresAt > now + 60_000) {
    return cachedToken.token
  }

  const clientId = process.env.CDEK_CLIENT_ID?.trim()
  const clientSecret = process.env.CDEK_CLIENT_SECRET?.trim()
  if (!clientId || !clientSecret) {
    throw new Error('CDEK credentials are not configured')
  }

  const body = new URLSearchParams({
    grant_type: 'client_credentials',
    client_id: clientId,
    client_secret: clientSecret,
  })

  const res = await fetch(`${getCdekBaseUrl()}/oauth/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: body.toString(),
    cache: 'no-store',
    signal: AbortSignal.timeout(8000),
  })

  if (!res.ok) {
    throw new Error(`CDEK auth failed: ${res.status}`)
  }

  const json = (await res.json()) as { access_token?: string; expires_in?: number }
  if (!json.access_token) {
    throw new Error('CDEK token missing in response')
  }

  cachedToken = {
    token: json.access_token,
    expiresAt: now + (json.expires_in ?? 3600) * 1000,
  }
  return cachedToken.token
}

async function getMinskCityCode(token: string): Promise<number> {
  if (cachedMinskCode) return cachedMinskCode

  const res = await fetch(
    `${getCdekBaseUrl()}/location/cities?country_codes=BY&city=${encodeURIComponent('Минск')}&size=1&lang=rus`,
    {
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store',
      signal: AbortSignal.timeout(8000),
    }
  )

  if (!res.ok) throw new Error('Не удалось определить код Минска в СДЭК')
  const cities = (await res.json()) as Array<{ code?: number }>
  const code = cities[0]?.code
  if (!code) throw new Error('Код Минска не найден в СДЭК')

  cachedMinskCode = code
  return code
}

async function resolveProductPackages(productId: number | null, quantity: number) {
  const pkg = { weight: 1200, length: 25, width: 25, height: 32 }

  if (productId) {
    const { data } = await getSupabasePublic()
      .from('products')
      .select('features')
      .eq('id', productId)
      .maybeSingle()

    const featuresText = ((data as { features?: string[] } | null)?.features ?? []).join(' ')
    const heightMatch = featuresText.match(/Высота\s+(\d+)/i)
    const widthMatch = featuresText.match(/ширина\s+(\d+)(?:\s*[*xх×]\s*(\d+))?/i)

    if (heightMatch) {
      const h = Math.min(145, Math.max(12, Number(heightMatch[1]) + 4))
      pkg.height = h
      if (h > 80) pkg.weight = 3500
    }
    if (widthMatch) {
      const w1 = Math.min(80, Math.max(12, Number(widthMatch[1]) + 4))
      const w2 = widthMatch[2] ? Math.min(80, Math.max(12, Number(widthMatch[2]) + 4)) : w1
      pkg.length = w1
      pkg.width = w2
    }
  }

  const safeQty = Math.max(1, Math.min(20, quantity))
  return Array.from({ length: safeQty }, () => ({ ...pkg }))
}

export async function searchCdekCities(query: string): Promise<CdekCity[]> {
  const q = query.trim()
  if (!hasCdekCredentials()) {
    if (!q) return FALLBACK_RU_CITIES.slice(0, 8)
    const low = q.toLowerCase()
    return FALLBACK_RU_CITIES.filter((c) => c.city.toLowerCase().includes(low)).slice(0, 8)
  }

  try {
    const token = await getCdekToken()
    const searchName = q || 'Москва'
    const res = await fetch(
      `${getCdekBaseUrl()}/location/cities?country_codes=RU&city=${encodeURIComponent(searchName)}&size=10&lang=rus`,
      {
        headers: { Authorization: `Bearer ${token}` },
        cache: 'no-store',
        signal: AbortSignal.timeout(8000),
      }
    )

    if (!res.ok) return FALLBACK_RU_CITIES.slice(0, 8)
    const raw = (await res.json()) as Array<{ code?: number; city?: string; region?: string }>
    return raw
      .filter((c): c is { code: number; city: string; region?: string } => Boolean(c.code && c.city))
      .map((c) => ({
        code: c.code,
        city: c.city,
        region: c.region ?? '',
      }))
  } catch {
    return FALLBACK_RU_CITIES.slice(0, 8)
  }
}

export async function calculateCdekShipping(input: {
  cityCode?: number
  cityName: string
  subtype: 'pvz' | 'door'
  productId: number | null
  quantity: number
}): Promise<CdekCalcResponse> {
  const cityName = input.cityName.trim()
  if (cityName.length < 2) {
    return {
      ok: false,
      isEstimate: true,
      resolvedCityCode: null,
      resolvedCityName: '',
      tariffs: [],
      pvzList: [],
      error: 'Укажите город в России для расчёта',
    }
  }

  const safeQty = Math.max(1, Math.min(100, Number(input.quantity) || 1))

  if (!hasCdekCredentials()) {
    const baseRub = input.subtype === 'door' ? 1150 : 750
    const estSum = baseRub + Math.max(0, safeQty - 1) * 350
    return {
      ok: true,
      isEstimate: true,
      resolvedCityCode: null,
      resolvedCityName: cityName,
      tariffs: [
        {
          tariffCode: input.subtype === 'door' ? 137 : 136,
          tariffName:
            input.subtype === 'door' ? 'СДЭК Посылка (до двери)' : 'СДЭК Посылка (до ПВЗ)',
          deliveryMode: input.subtype === 'door' ? 3 : 4,
          deliverySum: estSum,
          currency: 'RUB',
          periodMin: 3,
          periodMax: 6,
        },
      ],
      pvzList: [],
      note: 'Предварительный расчёт. Для точного тарифа СДЭК и списка ПВЗ добавьте CDEK_CLIENT_ID и CDEK_CLIENT_SECRET в .env.local.',
    }
  }

  try {
    const token = await getCdekToken()
    const fromCode = await getMinskCityCode(token)

    let toCode = input.cityCode && input.cityCode > 0 ? input.cityCode : 0
    let resolvedName = cityName

    if (!toCode) {
      const matches = await searchCdekCities(cityName)
      const exact = matches.find((m) => m.city.toLowerCase() === cityName.toLowerCase()) ?? matches[0]
      if (!exact?.code) {
        return {
          ok: false,
          isEstimate: false,
          resolvedCityCode: null,
          resolvedCityName: cityName,
          tariffs: [],
          pvzList: [],
          error: `Город "${cityName}" не найден в базе СДЭК`,
        }
      }
      toCode = exact.code
      resolvedName = exact.city
    }

    const packages = await resolveProductPackages(input.productId, safeQty)

    const calcPromise = fetch(`${getCdekBaseUrl()}/calculator/tarifflist`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        type: 1,
        from_location: { code: fromCode },
        to_location: { code: toCode },
        packages,
      }),
      cache: 'no-store',
      signal: AbortSignal.timeout(10000),
    })

    const pvzPromise =
      input.subtype === 'pvz'
        ? fetch(
            `${getCdekBaseUrl()}/deliverypoints?city_code=${toCode}&type=PVZ&is_handout=true&lang=rus`,
            {
              headers: { Authorization: `Bearer ${token}` },
              cache: 'no-store',
              signal: AbortSignal.timeout(10000),
            }
          )
        : Promise.resolve(null)

    const [calcRes, pvzRes] = await Promise.all([calcPromise, pvzPromise])

    if (!calcRes.ok) {
      return {
        ok: false,
        isEstimate: false,
        resolvedCityCode: toCode,
        resolvedCityName: resolvedName,
        tariffs: [],
        pvzList: [],
        error: 'Не удалось рассчитать тарифы СДЭК для выбранного города',
      }
    }

    const calcJson = (await calcRes.json()) as {
      tariff_codes?: Array<{
        tariff_code: number
        tariff_name: string
        delivery_mode: number
        delivery_sum: number
        currency?: string
        period_min: number
        period_max: number
      }>
    }

    const allowedModes = input.subtype === 'pvz' ? [2, 4] : [1, 3]
    const defaultCurrency =
      process.env.CDEK_CURRENCY || (process.env.CDEK_SANDBOX === 'true' ? 'RUB' : 'BYN')

    const tariffs = (calcJson.tariff_codes ?? [])
      .filter((t) => allowedModes.includes(t.delivery_mode) && t.delivery_sum > 0)
      .sort((a, b) => a.delivery_sum - b.delivery_sum)
      .slice(0, 5)
      .map((t) => ({
        tariffCode: t.tariff_code,
        tariffName: t.tariff_name,
        deliveryMode: t.delivery_mode,
        deliverySum: Math.round(t.delivery_sum * 100) / 100,
        currency: t.currency || defaultCurrency,
        periodMin: t.period_min,
        periodMax: t.period_max,
      }))

    let pvzList: CdekPvz[] = []
    if (pvzRes && pvzRes.ok) {
      const rawPvz = (await pvzRes.json()) as Array<{
        code?: string
        name?: string
        work_time?: string
        location?: { address?: string }
      }>
      pvzList = rawPvz
        .filter((p) => p.code && p.location?.address)
        .slice(0, 40)
        .map((p) => ({
          code: p.code ?? '',
          name: p.name ?? p.code ?? 'ПВЗ СДЭК',
          address: p.location?.address ?? '',
          workTime: p.work_time ?? '',
        }))
    }

    return {
      ok: tariffs.length > 0,
      isEstimate: false,
      resolvedCityCode: toCode,
      resolvedCityName: resolvedName,
      tariffs,
      pvzList,
      ...(tariffs.length === 0 ? { error: 'Нет доступных тарифов СДЭК для этого направления' } : {}),
    }
  } catch {
    return {
      ok: false,
      isEstimate: false,
      resolvedCityCode: null,
      resolvedCityName: cityName,
      tariffs: [],
      pvzList: [],
      error: 'СДЭК API временно недоступен. Попробуйте ещё раз.',
    }
  }
}
