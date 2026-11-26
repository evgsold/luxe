import { randomBytes, randomUUID } from 'node:crypto'
import { createClient, type SupabaseClient, type User } from '@supabase/supabase-js'
import { cookies, headers } from 'next/headers'
import type { Product } from '@/types/data'

export interface ProductRow {
  id: number
  name: string
  price: number | string
  old_price: number | string | null
  description: string
  category: string
  in_stock: boolean
  images: string[] | null
  features: string[] | null
  specifications: Product['specifications'] | null
  created_at?: string
  updated_at?: string
}

export type ReviewStatus = 'pending' | 'approved' | 'rejected'

export interface ProductReview {
  id: number
  productId: number
  productName?: string
  authorName: string
  rating: number
  comment: string
  status: ReviewStatus
  createdAt: string
}

export interface ProductReviewRow {
  id: number
  product_id: number
  author_name: string
  rating: number
  comment: string
  status: ReviewStatus
  created_at: string
  products?: { name: string } | Array<{ name: string }> | null
}

export type OrderStatus = 'new' | 'in_progress' | 'ready' | 'completed' | 'cancelled'
export type DeliveryMethod = 'pickup' | 'courier_minsk' | 'post_belarus' | 'cdek_russia'

export interface Order {
  id: number
  trackingCode: string
  trackingNumber: string
  productId: number | null
  productName: string
  quantity: number
  unitPrice: number | null
  totalPrice: number | null
  customerName: string
  customerPhone: string
  customerEmail: string
  customerTelegram: string
  deliveryMethod: DeliveryMethod
  deliverySubtype: string
  deliveryCost: number | null
  deliveryCurrency: string
  deliveryAddress: string
  colorPreference: string
  comment: string
  referenceImages: string[]
  status: OrderStatus
  adminNote: string
  createdAt: string
}

export interface OrderRow {
  id: number
  tracking_code: string | null
  tracking_number: string | null
  product_id: number | null
  product_name: string
  quantity: number
  unit_price: number | string | null
  total_price: number | string | null
  customer_name: string
  customer_phone: string
  customer_email: string
  customer_telegram: string
  delivery_method: DeliveryMethod
  delivery_subtype: string | null
  delivery_cost: number | string | null
  delivery_currency: string | null
  delivery_address: string
  color_preference: string
  comment: string
  reference_images: string[] | null
  status: OrderStatus
  admin_note: string
  created_at: string
}

export interface AuditLogEntry {
  id: number
  action: string
  actor: string
  ip: string
  details: Record<string, unknown>
  createdAt: string
}

export const STORAGE_BUCKET = 'products'
export const PRIVATE_ORDERS_BUCKET = 'order-references'
export const PRIVATE_REF_PREFIX = `private://${PRIVATE_ORDERS_BUCKET}/`

export const ACCESS_COOKIE = 'sb-access-token'
export const REFRESH_COOKIE = 'sb-refresh-token'

const SPEC_KEYS = ['brand', 'collection', 'style', 'room', 'warranty', 'country'] as const
const MAX_FILE_SIZE = 5 * 1024 * 1024
const MAX_FILES = 10

interface RateLimitEntry {
  count: number
  resetAt: number
}

const LOGIN_WINDOW_MS = 15 * 60 * 1000
const MAX_ATTEMPTS_PER_PAIR = 5
const MAX_ATTEMPTS_PER_IP = 10
const loginAttempts = new Map<string, RateLimitEntry>()

const REVIEW_PAIR_WINDOW_MS = 5 * 60 * 1000
const REVIEW_IP_WINDOW_MS = 15 * 60 * 1000
const reviewAttempts = new Map<string, RateLimitEntry>()

const orderAttempts = new Map<string, RateLimitEntry>()
const ORDER_WINDOW_MS = 15 * 60 * 1000

const trackAttempts = new Map<string, RateLimitEntry>()
const TRACK_WINDOW_MS = 15 * 60 * 1000

function pruneMap(map: Map<string, RateLimitEntry>, maxSize: number, now: number) {
  if (map.size <= maxSize) return
  for (const [k, v] of map) {
    if (v.resetAt <= now) map.delete(k)
  }
}

export function sanitizeText(raw: unknown, maxLen: number): string {
  const str = String(raw ?? '')
  let clean = ''
  for (let i = 0; i < str.length; i++) {
    const code = str.charCodeAt(i)
    if ((code >= 32 && code !== 127) || code === 9 || code === 10 || code === 13) {
      clean += str[i]
    }
  }
  return clean.trim().slice(0, maxLen)
}

/**
 * Вычисляет точный diff между предыдущим состоянием и новыми значениями.
 * Сохраняет только те поля, которые действительно изменились.
 */
export function computeFieldDiff<T extends Record<string, unknown>>(
  before: T,
  after: Partial<T>,
  keysToTrack?: (keyof T)[]
): Record<string, { from: unknown; to: unknown }> {
  const diff: Record<string, { from: unknown; to: unknown }> = {}
  const keys = keysToTrack ?? (Object.keys(after) as (keyof T)[])

  for (const key of keys) {
    if (key in after && after[key] !== undefined) {
      const oldVal = before[key]
      const newVal = after[key]
      const oldStr = JSON.stringify(oldVal)
      const newStr = JSON.stringify(newVal)
      if (oldStr !== newStr) {
        diff[String(key)] = { from: oldVal ?? null, to: newVal ?? null }
      }
    }
  }
  return diff
}

export async function getClientIp(): Promise<string> {
  const hdrs = await headers()
  const forwarded = hdrs.get('x-forwarded-for')
  if (forwarded) return forwarded.split(',')[0].trim().slice(0, 64)
  return hdrs.get('x-real-ip')?.trim().slice(0, 64) || 'unknown'
}

export async function logAuditEvent(
  action: string,
  actor = 'anonymous',
  details: Record<string, unknown> = {}
): Promise<void> {
  try {
    const ip = await getClientIp()
    await getSupabaseAdmin()
      .from('audit_logs')
      .insert({
        action: sanitizeText(action, 100),
        actor: sanitizeText(actor, 120),
        ip,
        details,
      })
  } catch {
    // Не роняем запрос из-за сбоя журнала
  }
}

export async function checkLoginRateLimit(
  email: string
): Promise<{ allowed: boolean; retryMin?: number }> {
  const now = Date.now()
  pruneMap(loginAttempts, 500, now)
  const ip = await getClientIp()

  const pair = loginAttempts.get(`pair:${ip}:${email.toLowerCase()}`)
  if (pair && pair.resetAt > now && pair.count >= MAX_ATTEMPTS_PER_PAIR) {
    return { allowed: false, retryMin: Math.ceil((pair.resetAt - now) / 60000) }
  }

  const byIp = loginAttempts.get(`ip:${ip}`)
  if (byIp && byIp.resetAt > now && byIp.count >= MAX_ATTEMPTS_PER_IP) {
    return { allowed: false, retryMin: Math.ceil((byIp.resetAt - now) / 60000) }
  }

  return { allowed: true }
}

export async function recordFailedLogin(email: string): Promise<void> {
  const now = Date.now()
  const ip = await getClientIp()
  for (const key of [`pair:${ip}:${email.toLowerCase()}`, `ip:${ip}`]) {
    const cur = loginAttempts.get(key)
    if (!cur || cur.resetAt <= now) {
      loginAttempts.set(key, { count: 1, resetAt: now + LOGIN_WINDOW_MS })
    } else {
      cur.count += 1
    }
  }
}

export async function clearLoginRateLimit(email: string): Promise<void> {
  const ip = await getClientIp()
  loginAttempts.delete(`pair:${ip}:${email.toLowerCase()}`)
}

export async function checkReviewRateLimit(productId: number): Promise<string | null> {
  const now = Date.now()
  pruneMap(reviewAttempts, 1000, now)
  const ip = await getClientIp()

  const pair = reviewAttempts.get(`rev-pair:${ip}:${productId}`)
  if (pair && pair.resetAt > now) {
    return 'Вы недавно уже оставляли оценку для этого товара. Попробуйте позже.'
  }

  const byIp = reviewAttempts.get(`rev-ip:${ip}`)
  if (byIp && byIp.resetAt > now && byIp.count >= 5) {
    return 'Слишком много отправок за короткое время. Попробуйте позже.'
  }

  return null
}

export async function recordReviewSubmission(productId: number): Promise<void> {
  const now = Date.now()
  const ip = await getClientIp()

  reviewAttempts.set(`rev-pair:${ip}:${productId}`, {
    count: 1,
    resetAt: now + REVIEW_PAIR_WINDOW_MS,
  })

  const ipKey = `rev-ip:${ip}`
  const cur = reviewAttempts.get(ipKey)
  if (!cur || cur.resetAt <= now) {
    reviewAttempts.set(ipKey, { count: 1, resetAt: now + REVIEW_IP_WINDOW_MS })
  } else {
    cur.count += 1
  }
}

export async function checkOrderRateLimit(): Promise<string | null> {
  const now = Date.now()
  pruneMap(orderAttempts, 500, now)
  const ip = await getClientIp()
  const cur = orderAttempts.get(`ord:${ip}`)
  if (cur && cur.resetAt > now && cur.count >= 3) {
    return 'Слишком много заказов за короткое время. Свяжитесь с нами в Telegram или попробуйте позже.'
  }
  return null
}

export async function recordOrderSubmission(): Promise<void> {
  const now = Date.now()
  const ip = await getClientIp()
  const key = `ord:${ip}`
  const cur = orderAttempts.get(key)
  if (!cur || cur.resetAt <= now) {
    orderAttempts.set(key, { count: 1, resetAt: now + ORDER_WINDOW_MS })
  } else {
    cur.count += 1
  }
}

const TRACK_ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ'

export function generateTrackingCode(): string {
  const bytes = randomBytes(8)
  let code = ''
  for (let i = 0; i < 8; i++) {
    code += TRACK_ALPHABET[bytes[i] % TRACK_ALPHABET.length]
  }
  return `3DF-${code}`
}

export async function checkTrackRateLimit(): Promise<string | null> {
  const now = Date.now()
  pruneMap(trackAttempts, 1000, now)
  const ip = await getClientIp()
  const cur = trackAttempts.get(`trk:${ip}`)
  if (cur && cur.resetAt > now && cur.count >= 15) {
    return 'Слишком много запросов проверки заказа. Попробуйте через несколько минут.'
  }
  return null
}

export async function recordTrackAttempt(): Promise<void> {
  const now = Date.now()
  const ip = await getClientIp()
  const key = `trk:${ip}`
  const cur = trackAttempts.get(key)
  if (!cur || cur.resetAt <= now) {
    trackAttempts.set(key, { count: 1, resetAt: now + TRACK_WINDOW_MS })
  } else {
    cur.count += 1
  }
}

function getEnv(name: string, fallback?: string): string {
  const raw = process.env[name] ?? (fallback ? process.env[fallback] : undefined)
  const value = raw?.trim().replace(/^["']|["']$/g, '')
  if (!value) throw new Error(`Missing env variable: ${name}`)
  return value
}

export function getSupabasePublic(): SupabaseClient {
  return createClient(
    getEnv('NEXT_PUBLIC_SUPABASE_URL'),
    getEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY', 'NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY'),
    { auth: { persistSession: false, autoRefreshToken: false } }
  )
}

export function getSupabaseAdmin(): SupabaseClient {
  return createClient(
    getEnv('NEXT_PUBLIC_SUPABASE_URL'),
    getEnv('SUPABASE_SERVICE_ROLE_KEY', 'SUPABASE_SECRET_KEY'),
    { auth: { persistSession: false, autoRefreshToken: false } }
  )
}

export function toProduct(row: ProductRow): Product {
  return {
    id: Number(row.id),
    name: row.name,
    price: Number(row.price),
    ...(row.old_price !== null && row.old_price !== undefined
      ? { oldPrice: Number(row.old_price) }
      : {}),
    description: row.description ?? '',
    category: row.category,
    inStock: Boolean(row.in_stock),
    images: Array.isArray(row.images) ? row.images : [],
    features: Array.isArray(row.features) ? row.features : [],
    specifications: row.specifications ?? {},
  }
}

export function toProductReview(row: ProductReviewRow): ProductReview {
  const productName = Array.isArray(row.products)
    ? row.products[0]?.name
    : row.products?.name

  return {
    id: Number(row.id),
    productId: Number(row.product_id),
    ...(productName ? { productName } : {}),
    authorName: row.author_name,
    rating: Number(row.rating),
    comment: row.comment ?? '',
    status: row.status,
    createdAt: row.created_at,
  }
}

export function toOrder(row: OrderRow): Order {
  return {
    id: Number(row.id),
    trackingCode: row.tracking_code ?? '',
    trackingNumber: row.tracking_number ?? '',
    productId: row.product_id !== null ? Number(row.product_id) : null,
    productName: row.product_name,
    quantity: Number(row.quantity),
    unitPrice: row.unit_price !== null ? Number(row.unit_price) : null,
    totalPrice: row.total_price !== null ? Number(row.total_price) : null,
    customerName: row.customer_name,
    customerPhone: row.customer_phone,
    customerEmail: row.customer_email ?? '',
    customerTelegram: row.customer_telegram ?? '',
    deliveryMethod: row.delivery_method,
    deliverySubtype: row.delivery_subtype ?? '',
    deliveryCost:
      row.delivery_cost !== null && row.delivery_cost !== undefined
        ? Number(row.delivery_cost)
        : null,
    deliveryCurrency: row.delivery_currency ?? 'BYN',
    deliveryAddress: row.delivery_address ?? '',
    colorPreference: row.color_preference ?? '',
    comment: row.comment ?? '',
    referenceImages: Array.isArray(row.reference_images) ? row.reference_images : [],
    status: row.status,
    adminNote: row.admin_note ?? '',
    createdAt: row.created_at,
  }
}

export async function verifySameOrigin(): Promise<void> {
  const hdrs = await headers()
  const origin = hdrs.get('origin')
  const referer = hdrs.get('referer')
  const trustedHost =
    process.env.VERCEL === '1'
      ? (hdrs.get('x-forwarded-host') ?? hdrs.get('host'))
      : hdrs.get('host')

  const allowedOrigins = (process.env.ALLOWED_ORIGINS ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)

  if (process.env.NEXT_PUBLIC_SITE_URL) {
    try {
      allowedOrigins.push(new URL(process.env.NEXT_PUBLIC_SITE_URL).origin)
    } catch {
      void 0
    }
  }

  const sourceUrl = origin || referer
  if (!sourceUrl) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('Forbidden: missing origin header')
    }
    return
  }

  let sourceOrigin = ''
  let sourceHost = ''
  try {
    const parsed = new URL(sourceUrl)
    sourceOrigin = parsed.origin
    sourceHost = parsed.host
  } catch {
    throw new Error('Forbidden: invalid origin')
  }

  if (allowedOrigins.length > 0 && allowedOrigins.includes(sourceOrigin)) {
    return
  }
  if (trustedHost && sourceHost === trustedHost) {
    return
  }

  throw new Error('Forbidden: cross-origin request rejected')
}

export async function getAdminUser(allowCookieRefresh = false): Promise<User | null> {
  const cookieStore = await cookies()
  const accessToken = cookieStore.get(ACCESS_COOKIE)?.value
  const refreshToken = cookieStore.get(REFRESH_COOKIE)?.value

  if (accessToken) {
    const { data, error } = await getSupabaseAdmin().auth.getUser(accessToken)
    if (!error && data.user?.app_metadata?.role === 'admin') {
      return data.user
    }
  }

  if (refreshToken) {
    const { data, error } = await getSupabasePublic().auth.refreshSession({
      refresh_token: refreshToken,
    })
    if (!error && data.session && data.user?.app_metadata?.role === 'admin') {
      if (allowCookieRefresh) {
        try {
          cookieStore.set(ACCESS_COOKIE, data.session.access_token, {
            httpOnly: true,
            sameSite: 'lax',
            secure: process.env.NODE_ENV === 'production',
            path: '/',
            maxAge: data.session.expires_in,
          })
          cookieStore.set(REFRESH_COOKIE, data.session.refresh_token, {
            httpOnly: true,
            sameSite: 'lax',
            secure: process.env.NODE_ENV === 'production',
            path: '/',
            maxAge: 60 * 60 * 24 * 30,
          })
        } catch {
      void 0
    }
      }
      return data.user
    }
  }

  return null
}

export async function requireAdmin(): Promise<User> {
  await verifySameOrigin()
  const user = await getAdminUser(true)
  if (!user) {
    throw new Error('Требуется авторизация администратора')
  }
  return user
}

function detectImageType(bytes: Uint8Array): { ext: string; contentType: string } | null {
  if (bytes.length < 12) return null
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return { ext: 'jpg', contentType: 'image/jpeg' }
  }
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) {
    return { ext: 'png', contentType: 'image/png' }
  }
  if (bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x38) {
    return { ext: 'gif', contentType: 'image/gif' }
  }
  if (
    bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 &&
    bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50
  ) {
    return { ext: 'webp', contentType: 'image/webp' }
  }
  if (bytes[4] === 0x66 && bytes[5] === 0x74 && bytes[6] === 0x79 && bytes[7] === 0x70) {
    const brand = String.fromCharCode(bytes[8], bytes[9], bytes[10], bytes[11])
    if (brand === 'avif' || brand === 'avis') {
      return { ext: 'avif', contentType: 'image/avif' }
    }
  }
  return null
}

export async function uploadImages(
  files: File[],
  folder = 'catalog',
  bucket: string = STORAGE_BUCKET
): Promise<string[]> {
  const validFiles = files.filter((f) => f && f.size > 0)
  if (validFiles.length === 0) return []
  if (validFiles.length > MAX_FILES) {
    throw new Error(`Максимум ${MAX_FILES} изображений за один запрос`)
  }

  const safeFolder = folder.replace(/[^a-zA-Z0-9_-]/g, '') || 'catalog'
  const supabase = getSupabaseAdmin()
  const uploadedPaths: string[] = []
  const storedRefs: string[] = []

  try {
    for (const file of validFiles) {
      if (file.size > MAX_FILE_SIZE) {
        throw new Error(`Файл "${file.name}" превышает лимит 5 МБ`)
      }

      const buffer = Buffer.from(await file.arrayBuffer())
      if (buffer.byteLength <= 0 || buffer.byteLength > MAX_FILE_SIZE) {
        throw new Error(`Файл "${file.name}" превышает реальный лимит 5 МБ`)
      }

      const detected = detectImageType(new Uint8Array(buffer))
      if (!detected) {
        throw new Error(`Файл "${file.name}" не является корректным JPEG, PNG, WebP, AVIF или GIF`)
      }

      const filePath = `${safeFolder}/${Date.now()}-${randomUUID()}.${detected.ext}`
      const { error } = await supabase.storage.from(bucket).upload(filePath, buffer, {
        contentType: detected.contentType,
        cacheControl: bucket === PRIVATE_ORDERS_BUCKET ? '3600' : '31536000',
        upsert: false,
      })
      if (error) throw new Error(error.message)

      uploadedPaths.push(filePath)
      if (bucket === PRIVATE_ORDERS_BUCKET) {
        storedRefs.push(`${PRIVATE_REF_PREFIX}${filePath}`)
      } else {
        const { data } = supabase.storage.from(bucket).getPublicUrl(filePath)
        storedRefs.push(data.publicUrl)
      }
    }
    return storedRefs
  } catch (err) {
    if (uploadedPaths.length > 0) {
      await supabase.storage.from(bucket).remove(uploadedPaths).catch(() => undefined)
    }
    throw err
  }
}

export async function signPrivateOrderImages(refs: string[]): Promise<string[]> {
  if (!refs.length) return []
  const supabase = getSupabaseAdmin()

  return Promise.all(
    refs.map(async (ref) => {
      if (!ref.startsWith(PRIVATE_REF_PREFIX)) return ref
      const rawPath = ref.slice(PRIVATE_REF_PREFIX.length)
      if (!rawPath || rawPath.includes('..') || rawPath.startsWith('/')) return ''
      const { data, error } = await supabase.storage
        .from(PRIVATE_ORDERS_BUCKET)
        .createSignedUrl(rawPath, 900)
      return !error && data?.signedUrl ? data.signedUrl : ''
    })
  ).then((urls) => urls.filter(Boolean))
}

export async function deleteImagesByUrls(urls: string[]): Promise<void> {
  if (!urls.length) return
  const supabaseUrl = getEnv('NEXT_PUBLIC_SUPABASE_URL').replace(/\/+$/, '')
  const publicPrefix = `${supabaseUrl}/storage/v1/object/public/${STORAGE_BUCKET}/`

  const publicPaths: string[] = []
  const privatePaths: string[] = []

  for (const url of urls) {
    if (url.startsWith(PRIVATE_REF_PREFIX)) {
      const p = url.slice(PRIVATE_REF_PREFIX.length)
      if (p && !p.includes('..') && !p.startsWith('/')) privatePaths.push(p)
      continue
    }
    if (url.startsWith(publicPrefix)) {
      const p = decodeURIComponent(url.slice(publicPrefix.length).split('?')[0])
      if (p && !p.includes('..') && !p.startsWith('/')) publicPaths.push(p)
    }
  }

  const supabase = getSupabaseAdmin()
  if (publicPaths.length > 0) {
    await supabase.storage.from(STORAGE_BUCKET).remove(publicPaths)
  }
  if (privatePaths.length > 0) {
    await supabase.storage.from(PRIVATE_ORDERS_BUCKET).remove(privatePaths)
  }
}

export function extractFeatures(formData: FormData): string[] | undefined {
  if (!formData.has('features')) return undefined
  const rawList = formData.getAll('features').filter((v): v is string => typeof v === 'string')
  const result: string[] = []
  for (const item of rawList) {
    for (const line of item.split(/\r?\n/)) {
      const trimmed = sanitizeText(line, 300)
      if (trimmed) result.push(trimmed)
      if (result.length >= 50) return result
    }
  }
  return result
}

export function extractSpecifications(
  formData: FormData,
  baseSpecs: Product['specifications'] = {}
): Product['specifications'] {
  const next: Record<string, string> = { ...baseSpecs }

  for (const key of SPEC_KEYS) {
    const fieldName = `specifications.${key}`
    if (formData.has(fieldName)) {
      const val = sanitizeText(formData.get(fieldName), 200)
      if (val) {
        next[key] = val
      } else {
        delete next[key]
      }
    }
  }

  return next as Product['specifications']
}

export function extractInStock(formData: FormData): boolean | undefined {
  if (!formData.has('inStock')) return undefined
  const vals = formData.getAll('inStock')
  const last = String(vals[vals.length - 1] ?? '').toLowerCase().trim()
  return last === 'true' || last === 'on' || last === '1'
}
