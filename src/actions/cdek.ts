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

const APISHIP_BASE_URL = 'https://api.apiship.ru/v1'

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

let cachedApiShipToken: string | null = null

function hasApiShipCredentials(): boolean {
  return Boolean(
    process.env.APISHIP_TOKEN?.trim() ||
      (process.env.APISHIP_LOGIN?.trim() && process.env.APISHIP_PASSWORD?.trim())
  )
}

async function getApiShipToken(): Promise<string> {
  const staticToken = process.env.APISHIP_TOKEN?.trim()
  if (staticToken) return staticToken
  if (cachedApiShipToken) return cachedApiShipToken

  const login = process.env.APISHIP_LOGIN?.trim()
  const password = process.env.APISHIP_PASSWORD?.trim()
  if (!login || !password) {
    throw new Error('ApiShip credentials are not configured')
  }

  const res = await fetch(`${APISHIP_BASE_URL}/users/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ login, password }),
    cache: 'no-store',
    signal: AbortSignal.timeout(8000),
  })

  if (!res.ok) {
    throw new Error(`ApiShip login failed: ${res.status}`)
  }

  const json = (await res.json()) as { token?: string }
  if (!json.token) {
    throw new Error('ApiShip token missing in response')
  }

  cachedApiShipToken = json.token
  return cachedApiShipToken
}

async function resolveProductPlaces(productId: number | null, quantity: number) {
  const place = { weight: 1200, length: 25, width: 25, height: 32 }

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
      place.height = h
      if (h > 80) place.weight = 3500
    }
    if (widthMatch) {
      const w1 = Math.min(80, Math.max(12, Number(widthMatch[1]) + 4))
      const w2 = widthMatch[2] ? Math.min(80, Math.max(12, Number(widthMatch[2]) + 4)) : w1
      place.length = w1
      place.width = w2
    }
  }

  const safeQty = Math.max(1, Math.min(20, quantity))
  return Array.from({ length: safeQty }, () => ({ ...place }))
}

export async function searchCdekCities(query: string): Promise<CdekCity[]> {
  const q = query.trim()
  const low = q.toLowerCase()
  const localMatches = q
    ? FALLBACK_RU_CITIES.filter((c) => c.city.toLowerCase().includes(low))
    : FALLBACK_RU_CITIES.slice(0, 8)

  if (!hasApiShipCredentials() || q.length < 2) {
    return localMatches.slice(0, 8)
  }

  try {
    const token = await getApiShipToken()
    const filter = encodeURIComponent(`countryCode=RU;name~${q}`)
    const res = await fetch(`${APISHIP_BASE_URL}/lists/cities?limit=10&offset=0&filter=${filter}`, {
      headers: { Authorization: token, Accept: 'application/json' },
      cache: 'no-store',
      signal: AbortSignal.timeout(6000),
    })

    if (!res.ok) return localMatches.slice(0, 8)

    const json = (await res.json()) as {
      rows?: Array<{ id?: number; name?: string; region?: string }>
    }
    const rows = Array.isArray(json.rows) ? json.rows : []
    if (rows.length === 0) return localMatches.slice(0, 8)

    return rows
      .filter((r) => r.name)
      .map((r) => ({
        code: Number(r.id ?? 0),
        city: String(r.name),
        region: String(r.region ?? ''),
      }))
  } catch {
    return localMatches.slice(0, 8)
  }
}

interface ApiShipTariffRaw {
  tariffId?: number
  tariffName?: string
  deliveryCost?: number
  currency?: string
  daysMin?: number
  daysMax?: number
  workDaysMin?: number
  workDaysMax?: number
  calendarDaysMin?: number
  calendarDaysMax?: number
}

interface ApiShipProviderGroup {
  providerKey?: string
  tariffs?: ApiShipTariffRaw[]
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

  // Если токен/логин ApiShip ещё не заданы в .env.local — даём предварительный ориентир
  if (!hasApiShipCredentials()) {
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
          deliveryMode: input.subtype === 'door' ? 1 : 2,
          deliverySum: estSum,
          currency: 'RUB',
          periodMin: 3,
          periodMax: 6,
        },
      ],
      pvzList: [],
      note: 'Предварительный расчёт. Для живого расчёта через ApiShip добавьте APISHIP_TOKEN (или APISHIP_LOGIN и APISHIP_PASSWORD) в .env.local.',
    }
  }

  try {
    const token = await getApiShipToken()
    const places = await resolveProductPlaces(input.productId, safeQty)

    const calcPromise = fetch(`${APISHIP_BASE_URL}/calculator`, {
      method: 'POST',
      headers: {
        Authorization: token,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        from: { countryCode: 'BY', city: 'Минск' },
        to: { countryCode: 'RU', city: cityName },
        places,
        providerKeys: ['cdek'],
        pickupTypes: [1, 2],
        deliveryTypes: [input.subtype === 'pvz' ? 2 : 1],
      }),
      cache: 'no-store',
      signal: AbortSignal.timeout(10000),
    })

    const pvzFilter = encodeURIComponent(`providerKey=cdek;city=${cityName};availableOperation=[2,3]`)
    const pvzPromise =
      input.subtype === 'pvz'
        ? fetch(`${APISHIP_BASE_URL}/lists/points?limit=40&offset=0&filter=${pvzFilter}`, {
            headers: { Authorization: token, Accept: 'application/json' },
            cache: 'no-store',
            signal: AbortSignal.timeout(10000),
          })
        : Promise.resolve(null)

    const [calcRes, pvzRes] = await Promise.all([calcPromise, pvzPromise])

    if (calcRes.status === 401) {
      cachedApiShipToken = null
    }

    if (!calcRes.ok) {
      return {
        ok: false,
        isEstimate: false,
        resolvedCityCode: null,
        resolvedCityName: cityName,
        tariffs: [],
        pvzList: [],
        error: 'Не удалось рассчитать тарифы СДЭК через ApiShip для выбранного города',
      }
    }

    const calcJson = (await calcRes.json()) as {
      deliveryToPoint?: ApiShipProviderGroup[]
      deliveryToDoor?: ApiShipProviderGroup[]
    }

    const groups =
      (input.subtype === 'pvz' ? calcJson.deliveryToPoint : calcJson.deliveryToDoor) ?? []

    const rawTariffs: ApiShipTariffRaw[] = []
    for (const group of groups) {
      if (Array.isArray(group.tariffs)) {
        rawTariffs.push(...group.tariffs)
      } else if (typeof (group as unknown as ApiShipTariffRaw).deliveryCost === 'number') {
        rawTariffs.push(group as unknown as ApiShipTariffRaw)
      }
    }

    const tariffs = rawTariffs
      .filter((t) => typeof t.deliveryCost === 'number' && t.deliveryCost > 0)
      .sort((a, b) => (a.deliveryCost ?? 0) - (b.deliveryCost ?? 0))
      .slice(0, 5)
      .map((t) => ({
        tariffCode: Number(t.tariffId ?? 0),
        tariffName: t.tariffName || 'СДЭК',
        deliveryMode: input.subtype === 'pvz' ? 2 : 1,
        deliverySum: Math.round(Number(t.deliveryCost) * 100) / 100,
        currency: t.currency || 'RUB',
        periodMin: Number(t.workDaysMin ?? t.daysMin ?? t.calendarDaysMin ?? 3),
        periodMax: Number(t.workDaysMax ?? t.daysMax ?? t.calendarDaysMax ?? 6),
      }))

    let pvzList: CdekPvz[] = []
    if (pvzRes && pvzRes.ok) {
      const rawJson = (await pvzRes.json()) as {
        rows?: Array<{
          id?: number
          code?: string
          name?: string
          address?: string
          timetable?: string
          workTime?: string
        }>
      }
      const rows = Array.isArray(rawJson.rows) ? rawJson.rows : []
      pvzList = rows
        .filter((p) => p.address || p.name)
        .slice(0, 40)
        .map((p) => ({
          code: String(p.code ?? p.id ?? ''),
          name: String(p.name ?? p.code ?? 'ПВЗ СДЭК'),
          address: String(p.address ?? ''),
          workTime: String(p.workTime ?? p.timetable ?? ''),
        }))
    }

    return {
      ok: tariffs.length > 0,
      isEstimate: false,
      resolvedCityCode: null,
      resolvedCityName: cityName,
      tariffs,
      pvzList,
      ...(tariffs.length === 0 ? { error: 'Нет доступных тарифов СДЭК для этого города' } : {}),
    }
  } catch {
    return {
      ok: false,
      isEstimate: false,
      resolvedCityCode: null,
      resolvedCityName: cityName,
      tariffs: [],
      pvzList: [],
      error: 'Сервис расчёта ApiShip временно недоступен. Попробуйте ещё раз.',
    }
  }
}
