'use server'

import { revalidatePath } from 'next/cache'
import { cookies } from 'next/headers'
import type { Product } from '@/types/data'
import {
  ACCESS_COOKIE,
  REFRESH_COOKIE,
  checkLoginRateLimit,
  checkReviewRateLimit,
  clearLoginRateLimit,
  computeFieldDiff,
  deleteImagesByUrls,
  extractFeatures,
  extractInStock,
  extractSpecifications,
  getAdminUser,
  getSupabaseAdmin,
  getSupabasePublic,
  logAuditEvent,
  recordFailedLogin,
  recordReviewSubmission,
  requireAdmin,
  sanitizeText,
  toProduct,
  toProductReview,
  uploadImages,
  verifySameOrigin,
  type AuditLogEntry,
  type ProductReview,
  type ProductReviewRow,
  type ProductRow,
  type ReviewStatus,
} from '@/lib/supabase'

export interface ProductFilters {
  category?: string
  inStock?: boolean
  discountedOnly?: boolean
  search?: string
  sort?: 'newest' | 'oldest' | 'price_asc' | 'price_desc'
}

export interface ProductRatingSummary {
  average: number
  count: number
}

function safeRevalidate(productId?: number | string) {
  try {
    revalidatePath('/', 'layout')
    revalidatePath('/catalog')
    revalidatePath('/admin')
    revalidatePath('/[locale]/catalog', 'page')
    revalidatePath('/[locale]/admin', 'page')
    if (productId !== undefined) {
      revalidatePath(`/catalog/${productId}`)
      revalidatePath('/[locale]/catalog/[id]', 'page')
    }
  } catch {
      void 0
    }
}

function validatePrice(raw: unknown, fieldName: string): number {
  const num = Number(raw)
  if (!Number.isFinite(num) || num < 0 || num > 1_000_000) {
    throw new Error(`Поле "${fieldName}" должно быть числом от 0 до 1 000 000`)
  }
  return Math.round(num * 100) / 100
}

export async function getAllProducts(filters?: ProductFilters): Promise<Product[]> {
  let query = getSupabasePublic().from('products').select('*')

  if (filters?.category) query = query.eq('category', sanitizeText(filters.category, 100))
  if (typeof filters?.inStock === 'boolean') query = query.eq('in_stock', filters.inStock)

  if (filters?.search) {
    const safe = sanitizeText(filters.search, 100).replace(/[,().%_*\\]/g, ' ').trim()
    if (safe) {
      query = query.or(`name.ilike.%${safe}%,description.ilike.%${safe}%,category.ilike.%${safe}%`)
    }
  }

  switch (filters?.sort) {
    case 'price_asc':
      query = query.order('price', { ascending: true }).order('id', { ascending: false })
      break
    case 'price_desc':
      query = query.order('price', { ascending: false }).order('id', { ascending: false })
      break
    case 'oldest':
      query = query.order('created_at', { ascending: true }).order('id', { ascending: true })
      break
    default:
      query = query.order('created_at', { ascending: false }).order('id', { ascending: false })
  }

  const { data, error } = await query
  if (error) return []

  let items = (data ?? []).map((row) => toProduct(row as ProductRow))
  if (filters?.discountedOnly) {
    items = items.filter((p) => p.oldPrice !== undefined && p.oldPrice > p.price)
  }
  return items
}

export async function getProductById(id: string | number): Promise<Product | undefined> {
  const numId = Number(id)
  if (!Number.isSafeInteger(numId) || numId <= 0) return undefined

  const { data, error } = await getSupabasePublic()
    .from('products')
    .select('*')
    .eq('id', numId)
    .maybeSingle()

  if (error || !data) return undefined
  return toProduct(data as ProductRow)
}

export async function createProduct(formData: FormData): Promise<Product> {
  const admin = await requireAdmin()

  const name = sanitizeText(formData.get('name'), 200)
  const category = sanitizeText(formData.get('category'), 100)
  const description = sanitizeText(formData.get('description'), 5000)

  if (!name) throw new Error('Название товара обязательно')
  if (!category) throw new Error('Категория обязательна')

  const price = validatePrice(formData.get('price'), 'Цена')
  const rawOldPrice = sanitizeText(formData.get('oldPrice'), 40)
  const oldPrice = rawOldPrice !== '' ? validatePrice(rawOldPrice, 'Старая цена') : null

  const imageFiles = formData
    .getAll('images')
    .filter((f): f is File => f instanceof File && f.size > 0)
  const uploadedUrls = await uploadImages(imageFiles, 'catalog')

  try {
    const insertPayload = {
      name,
      price,
      old_price: oldPrice,
      description,
      category,
      in_stock: extractInStock(formData) ?? false,
      images: uploadedUrls,
      features: extractFeatures(formData) ?? [],
      specifications: extractSpecifications(formData),
    }

    const { data, error } = await getSupabaseAdmin()
      .from('products')
      .insert(insertPayload)
      .select('*')
      .single()

    if (error) throw new Error(error.message)

    const product = toProduct(data as ProductRow)
    await logAuditEvent('product.create', admin.email ?? admin.id, {
      productId: product.id,
      attributes: {
        name: product.name,
        price: product.price,
        category: product.category,
        inStock: product.inStock,
      },
    })
    safeRevalidate(product.id)
    return product
  } catch (err) {
    if (uploadedUrls.length > 0) await deleteImagesByUrls(uploadedUrls).catch(() => undefined)
    throw err
  }
}

export async function updateProduct(
  id: string | number,
  formData: FormData
): Promise<Product | null> {
  const admin = await requireAdmin()

  const numId = Number(id)
  if (!Number.isSafeInteger(numId) || numId <= 0) return null

  const supabase = getSupabaseAdmin()
  const { data: existingData } = await supabase
    .from('products')
    .select('*')
    .eq('id', numId)
    .maybeSingle()

  if (!existingData) return null
  const existing = existingData as Record<string, unknown>

  const newImageFiles = formData
    .getAll('images')
    .filter((f): f is File => f instanceof File && f.size > 0)
  const appendImages = formData.get('imageMode') === 'append'

  let uploadedUrls: string[] = []
  let nextImages = (existing.images as string[] | null) ?? []
  let imagesToDelete: string[] = []

  if (newImageFiles.length > 0) {
    uploadedUrls = await uploadImages(newImageFiles, 'catalog')
    if (appendImages) {
      nextImages = [...nextImages, ...uploadedUrls]
    } else {
      imagesToDelete = [...nextImages]
      nextImages = uploadedUrls
    }
  }

  try {
    const updatePayload: Record<string, unknown> = {
      specifications: extractSpecifications(
        formData,
        (existing.specifications as Product['specifications'] | null) ?? {}
      ),
    }

    if (formData.has('name')) {
      const name = sanitizeText(formData.get('name'), 200)
      if (!name) throw new Error('Название не может быть пустым')
      updatePayload.name = name
    }
    if (formData.has('category')) {
      const category = sanitizeText(formData.get('category'), 100)
      if (!category) throw new Error('Категория не может быть пустой')
      updatePayload.category = category
    }
    if (formData.has('description')) {
      updatePayload.description = sanitizeText(formData.get('description'), 5000)
    }
    if (formData.has('price')) {
      updatePayload.price = validatePrice(formData.get('price'), 'Цена')
    }
    if (formData.has('oldPrice')) {
      const rawOldPrice = sanitizeText(formData.get('oldPrice'), 40)
      updatePayload.old_price =
        rawOldPrice === '' ? null : validatePrice(rawOldPrice, 'Старая цена')
    }

    const inStock = extractInStock(formData)
    if (inStock !== undefined) updatePayload.in_stock = inStock

    const features = extractFeatures(formData)
    if (features !== undefined) updatePayload.features = features

    if (newImageFiles.length > 0) updatePayload.images = nextImages

    const diff = computeFieldDiff(existing, updatePayload)

    const { data: updated, error } = await supabase
      .from('products')
      .update(updatePayload)
      .eq('id', numId)
      .select('*')
      .single()

    if (error) throw new Error(error.message)

    if (imagesToDelete.length > 0) {
      await deleteImagesByUrls(imagesToDelete).catch(() => undefined)
    }

    const product = toProduct(updated as ProductRow)
    await logAuditEvent('product.update', admin.email ?? admin.id, {
      productId: numId,
      changes: diff,
    })
    safeRevalidate(product.id)
    return product
  } catch (err) {
    if (uploadedUrls.length > 0) await deleteImagesByUrls(uploadedUrls).catch(() => undefined)
    throw err
  }
}

export async function toggleProductStock(id: string | number): Promise<void> {
  const admin = await requireAdmin()
  const numId = Number(id)
  if (!Number.isSafeInteger(numId) || numId <= 0) throw new Error('Некорректный ID')

  const supabase = getSupabaseAdmin()
  const { data: row } = await supabase
    .from('products')
    .select('in_stock')
    .eq('id', numId)
    .maybeSingle()

  if (!row) throw new Error('Товар не найден')

  const oldStock = Boolean((row as { in_stock: boolean }).in_stock)
  const nextStock = !oldStock

  const { error } = await supabase
    .from('products')
    .update({ in_stock: nextStock })
    .eq('id', numId)

  if (error) throw new Error(error.message)
  await logAuditEvent('product.toggle_stock', admin.email ?? admin.id, {
    productId: numId,
    changes: {
      in_stock: { from: oldStock, to: nextStock },
    },
  })
  safeRevalidate(numId)
}

export async function duplicateProduct(id: string | number): Promise<Product> {
  const admin = await requireAdmin()
  const numId = Number(id)
  if (!Number.isSafeInteger(numId) || numId <= 0) throw new Error('Некорректный ID')

  const supabase = getSupabaseAdmin()
  const { data: row } = await supabase.from('products').select('*').eq('id', numId).maybeSingle()
  if (!row) throw new Error('Товар не найден')

  const src = row as ProductRow
  const { data: created, error } = await supabase
    .from('products')
    .insert({
      name: `${src.name} (копия)`.slice(0, 200),
      price: src.price,
      old_price: src.old_price,
      description: src.description,
      category: src.category,
      in_stock: false,
      images: [],
      features: src.features ?? [],
      specifications: src.specifications ?? {},
    })
    .select('*')
    .single()

  if (error) throw new Error(error.message)

  const product = toProduct(created as ProductRow)
  await logAuditEvent('product.duplicate', admin.email ?? admin.id, {
    sourceId: numId,
    newId: product.id,
    name: product.name,
  })
  safeRevalidate(product.id)
  return product
}

export async function deleteProduct(id: string | number): Promise<boolean> {
  const admin = await requireAdmin()

  const numId = Number(id)
  if (!Number.isSafeInteger(numId) || numId <= 0) return false

  const supabase = getSupabaseAdmin()
  const { data: existing } = await supabase
    .from('products')
    .select('*')
    .eq('id', numId)
    .maybeSingle()

  if (!existing) return false

  const { error } = await supabase.from('products').delete().eq('id', numId)
  if (error) return false

  const images = (existing as { images: string[] | null }).images
  if (images?.length) {
    await deleteImagesByUrls(images).catch(() => undefined)
  }

  await logAuditEvent('product.delete', admin.email ?? admin.id, {
    productId: numId,
    deletedSnapshot: {
      name: existing.name,
      price: existing.price,
      category: existing.category,
    },
  })
  safeRevalidate(numId)
  return true
}

export async function makePrimaryProductImage(
  id: string | number,
  imageUrl: string
): Promise<Product | null> {
  const admin = await requireAdmin()
  const numId = Number(id)
  if (!Number.isSafeInteger(numId) || numId <= 0) return null

  const supabase = getSupabaseAdmin()
  const { data: row } = await supabase
    .from('products')
    .select('images')
    .eq('id', numId)
    .maybeSingle()

  if (!row) return null
  const current = (row as { images: string[] | null }).images ?? []
  if (!current.includes(imageUrl)) throw new Error('Изображение не принадлежит этому товару')

  const next = [imageUrl, ...current.filter((u) => u !== imageUrl)]
  const { data: updated, error } = await supabase
    .from('products')
    .update({ images: next })
    .eq('id', numId)
    .select('*')
    .single()

  if (error) throw new Error(error.message)

  await logAuditEvent('product.set_primary_image', admin.email ?? admin.id, {
    productId: numId,
    changes: {
      primary_image: { from: current[0] ?? null, to: imageUrl },
    },
  })

  safeRevalidate(numId)
  return toProduct(updated as ProductRow)
}

export async function deleteProductImage(
  id: string | number,
  imageUrl: string
): Promise<Product | null> {
  const admin = await requireAdmin()

  const numId = Number(id)
  if (!Number.isSafeInteger(numId) || numId <= 0) return null

  const supabase = getSupabaseAdmin()
  const { data: row } = await supabase
    .from('products')
    .select('images')
    .eq('id', numId)
    .maybeSingle()

  if (!row) return null

  const currentImages = (row as { images: string[] | null }).images ?? []
  if (!currentImages.includes(imageUrl)) {
    throw new Error('Изображение не найдено в товаре')
  }

  const nextImages = currentImages.filter((url) => url !== imageUrl)
  const { data: updated, error } = await supabase
    .from('products')
    .update({ images: nextImages })
    .eq('id', numId)
    .select('*')
    .single()

  if (error) throw new Error(error.message)

  await deleteImagesByUrls([imageUrl]).catch(() => undefined)
  await logAuditEvent('product.delete_image', admin.email ?? admin.id, {
    productId: numId,
    deletedImage: imageUrl,
  })
  safeRevalidate(numId)
  return toProduct(updated as ProductRow)
}

export async function getAdminSession(): Promise<{ id: string; email?: string } | null> {
  const user = await getAdminUser(false)
  return user ? { id: user.id, email: user.email } : null
}

export async function loginAdmin(
  formData: FormData
): Promise<{ ok: boolean; error?: string }> {
  try {
    await verifySameOrigin()
  } catch {
    return { ok: false, error: 'Недопустимый источник запроса' }
  }

  const email = sanitizeText(formData.get('email'), 120).toLowerCase()
  const password = String(formData.get('password') ?? '')

  if (!email || !password) {
    return { ok: false, error: 'Введите email и пароль' }
  }

  const limit = await checkLoginRateLimit(email)
  if (!limit.allowed) {
    await logAuditEvent('admin.login_locked', email)
    return {
      ok: false,
      error: `Слишком много неудачных попыток. Повторите через ${limit.retryMin} мин.`,
    }
  }

  const { data, error } = await getSupabasePublic().auth.signInWithPassword({ email, password })

  if (error || !data.session || !data.user || data.user.app_metadata?.role !== 'admin') {
    await recordFailedLogin(email)
    await logAuditEvent('admin.login_failed', email)
    await new Promise((r) => setTimeout(r, 400))
    return { ok: false, error: 'Неверный email или пароль' }
  }

  await clearLoginRateLimit(email)
  await logAuditEvent('admin.login_success', data.user.email ?? data.user.id)

  const cookieStore = await cookies()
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

  safeRevalidate()
  return { ok: true }
}

export async function logoutAdmin(scope: 'local' | 'global' = 'local'): Promise<void> {
  await verifySameOrigin().catch(() => undefined)
  const cookieStore = await cookies()
  const accessToken = cookieStore.get(ACCESS_COOKIE)?.value
  const user = await getAdminUser(false)
  if (accessToken) {
    await getSupabaseAdmin().auth.admin.signOut(accessToken, scope).catch(() => undefined)
  }
  if (user) {
    await logAuditEvent('admin.logout', user.email ?? user.id, { scope })
  }
  cookieStore.delete(ACCESS_COOKIE)
  cookieStore.delete(REFRESH_COOKIE)
  safeRevalidate()
}

export async function getCatalogStats() {
  await requireAdmin()
  const products = await getAllProducts()

  const categories: Record<string, number> = {}
  let inStockCount = 0
  let discountedCount = 0
  let sumPrice = 0

  for (const p of products) {
    if (p.inStock) inStockCount++
    if (p.oldPrice && p.oldPrice > p.price) discountedCount++
    sumPrice += p.price
    categories[p.category] = (categories[p.category] ?? 0) + 1
  }

  return {
    total: products.length,
    inStock: inStockCount,
    outOfStock: products.length - inStockCount,
    discounted: discountedCount,
    avgPrice: products.length ? Math.round((sumPrice / products.length) * 100) / 100 : 0,
    categoryList: Object.keys(categories).sort(),
    categories,
  }
}

export async function bulkUpdateStock(ids: number[], inStock: boolean): Promise<void> {
  const admin = await requireAdmin()
  if (!ids.length) return
  const { error } = await getSupabaseAdmin()
    .from('products')
    .update({ in_stock: inStock })
    .in('id', ids)
  if (error) throw new Error(error.message)
  await logAuditEvent('product.bulk_stock', admin.email ?? admin.id, {
    ids,
    changes: { in_stock: { to: inStock } },
  })
  safeRevalidate()
}

export async function bulkUpdateCategory(ids: number[], category: string): Promise<void> {
  const admin = await requireAdmin()
  const cleanCat = sanitizeText(category, 100)
  if (!ids.length || !cleanCat) throw new Error('Укажите категорию')
  const { error } = await getSupabaseAdmin()
    .from('products')
    .update({ category: cleanCat })
    .in('id', ids)
  if (error) throw new Error(error.message)
  await logAuditEvent('product.bulk_category', admin.email ?? admin.id, {
    ids,
    changes: { category: { to: cleanCat } },
  })
  safeRevalidate()
}

export async function bulkApplyDiscount(ids: number[], percent: number): Promise<void> {
  const admin = await requireAdmin()
  if (!ids.length) return
  if (!Number.isFinite(percent) || percent <= 0 || percent >= 100) {
    throw new Error('Скидка должна быть от 1 до 99%')
  }

  const supabase = getSupabaseAdmin()
  const { data: rows, error } = await supabase
    .from('products')
    .select('id, price, old_price')
    .in('id', ids)

  if (error) throw new Error(error.message)

  const diffSummary: Record<number, { oldPrice: number; newPrice: number }> = {}

  await Promise.all(
    (rows ?? []).map((row) => {
      const base = row.old_price !== null ? Number(row.old_price) : Number(row.price)
      const discounted = Math.round(base * (1 - percent / 100) * 100) / 100
      diffSummary[row.id] = { oldPrice: base, newPrice: discounted }
      return supabase.from('products').update({ old_price: base, price: discounted }).eq('id', row.id)
    })
  )

  await logAuditEvent('product.bulk_discount', admin.email ?? admin.id, {
    percent,
    affected: diffSummary,
  })
  safeRevalidate()
}

export async function bulkResetDiscount(ids: number[]): Promise<void> {
  const admin = await requireAdmin()
  if (!ids.length) return

  const supabase = getSupabaseAdmin()
  const { data: rows, error } = await supabase
    .from('products')
    .select('id, price, old_price')
    .in('id', ids)
    .not('old_price', 'is', null)

  if (error) throw new Error(error.message)

  await Promise.all(
    (rows ?? []).map((row) =>
      supabase
        .from('products')
        .update({ price: Number(row.old_price), old_price: null })
        .eq('id', row.id)
    )
  )
  await logAuditEvent('product.bulk_reset_discount', admin.email ?? admin.id, { ids })
  safeRevalidate()
}

export async function bulkDeleteProducts(ids: number[]): Promise<void> {
  const admin = await requireAdmin()
  if (!ids.length) return

  const { data, error } = await getSupabaseAdmin()
    .from('products')
    .delete()
    .in('id', ids)
    .select('id, images, name')

  if (error) throw new Error(error.message)

  const allImages = (data ?? []).flatMap((r) => (r as { images: string[] | null }).images ?? [])
  if (allImages.length > 0) {
    await deleteImagesByUrls(allImages).catch(() => undefined)
  }

  await logAuditEvent('product.bulk_delete', admin.email ?? admin.id, {
    deletedProducts: (data ?? []).map((p) => ({ id: p.id, name: p.name })),
  })
  safeRevalidate()
}

export async function getApprovedReviews(
  productId: string | number
): Promise<{ reviews: ProductReview[]; summary: ProductRatingSummary }> {
  const numId = Number(productId)
  if (!Number.isSafeInteger(numId) || numId <= 0) {
    return { reviews: [], summary: { average: 0, count: 0 } }
  }

  const { data, error } = await getSupabasePublic()
    .from('product_reviews')
    .select('id, product_id, author_name, rating, comment, status, created_at')
    .eq('product_id', numId)
    .eq('status', 'approved')
    .order('created_at', { ascending: false })

  if (error || !data) return { reviews: [], summary: { average: 0, count: 0 } }

  const reviews = (data as ProductReviewRow[]).map(toProductReview)
  const count = reviews.length
  const average =
    count > 0
      ? Math.round((reviews.reduce((sum, r) => sum + r.rating, 0) / count) * 10) / 10
      : 0

  return { reviews, summary: { average, count } }
}

export async function submitProductReview(
  formData: FormData
): Promise<{ ok: boolean; error?: string }> {
  try {
    await verifySameOrigin()
  } catch {
    return { ok: false, error: 'Недопустимый источник запроса' }
  }

  if (sanitizeText(formData.get('website'), 50) !== '') {
    return { ok: true }
  }

  const privacyConsentRaw = String(formData.get('privacyConsent') ?? '').toLowerCase().trim()
  const hasConsent =
    privacyConsentRaw === 'on' || privacyConsentRaw === 'true' || privacyConsentRaw === '1'
  if (!hasConsent) {
    return { ok: false, error: 'Необходимо подтвердить согласие на обработку персональных данных' }
  }

  const productId = Number(formData.get('productId'))
  const authorName = sanitizeText(formData.get('authorName'), 80)
  const rating = Number(formData.get('rating'))
  const comment = sanitizeText(formData.get('comment'), 1500)

  if (!Number.isSafeInteger(productId) || productId <= 0) {
    return { ok: false, error: 'Некорректный товар' }
  }
  if (authorName.length < 2) {
    return { ok: false, error: 'Введите имя (минимум 2 символа)' }
  }
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return { ok: false, error: 'Выберите оценку от 1 до 5' }
  }

  const rateError = await checkReviewRateLimit(productId)
  if (rateError) {
    return { ok: false, error: rateError }
  }

  const { data: productExists } = await getSupabasePublic()
    .from('products')
    .select('id')
    .eq('id', productId)
    .maybeSingle()

  if (!productExists) {
    return { ok: false, error: 'Товар не найден в базе данных' }
  }

  const { error: insertErr } = await getSupabaseAdmin()
    .from('product_reviews')
    .insert({
      product_id: productId,
      author_name: authorName,
      rating,
      comment,
      status: 'pending',
      consent_accepted: true,
      consent_at: new Date().toISOString(),
    })

  if (insertErr) {
    return { ok: false, error: 'Не удалось сохранить отзыв' }
  }

  await recordReviewSubmission(productId)
  await logAuditEvent('review.submit', 'customer', {
    productId,
    authorName,
    rating,
  })
  safeRevalidate(productId)
  return { ok: true }
}

export async function getAdminReviews(
  statusFilter: ReviewStatus | 'all' = 'all'
): Promise<{
  reviews: ProductReview[]
  counts: { pending: number; approved: number; rejected: number; total: number }
}> {
  await requireAdmin()

  const { data, error } = await getSupabaseAdmin()
    .from('product_reviews')
    .select('id, product_id, author_name, rating, comment, status, created_at, products(name)')
    .order('created_at', { ascending: false })

  if (error || !data) {
    return { reviews: [], counts: { pending: 0, approved: 0, rejected: 0, total: 0 } }
  }

  const all = (data as ProductReviewRow[]).map(toProductReview)
  const counts = { pending: 0, approved: 0, rejected: 0, total: all.length }
  for (const r of all) {
    counts[r.status] += 1
  }

  const reviews = statusFilter === 'all' ? all : all.filter((r) => r.status === statusFilter)
  return { reviews, counts }
}

export async function moderateReview(
  reviewId: string | number,
  status: ReviewStatus
): Promise<void> {
  const admin = await requireAdmin()
  const numId = Number(reviewId)
  if (!Number.isSafeInteger(numId) || numId <= 0) throw new Error('Некорректный ID отзыва')
  if (status !== 'approved' && status !== 'rejected' && status !== 'pending') {
    throw new Error('Некорректный статус')
  }

  const supabase = getSupabaseAdmin()
  const { data: existing } = await supabase.from('product_reviews').select('status, product_id, author_name').eq('id', numId).maybeSingle()
  if (!existing) throw new Error('Отзыв не найден')

  const { error } = await supabase
    .from('product_reviews')
    .update({ status, moderated_at: new Date().toISOString() })
    .eq('id', numId)

  if (error) throw new Error(error.message)

  await logAuditEvent('review.moderate', admin.email ?? admin.id, {
    reviewId: numId,
    productId: existing.product_id,
    authorName: existing.author_name,
    changes: {
      status: { from: existing.status, to: status },
    },
  })

  safeRevalidate(existing.product_id)
}

export async function approveAllPendingReviews(): Promise<number> {
  const admin = await requireAdmin()
  const supabase = getSupabaseAdmin()

  const { data, error } = await supabase
    .from('product_reviews')
    .update({ status: 'approved', moderated_at: new Date().toISOString() })
    .eq('status', 'pending')
    .select('id, product_id')

  if (error) throw new Error(error.message)

  const affectedProductIds = Array.from(
    new Set((data ?? []).map((r) => (r as { product_id: number }).product_id))
  )
  await logAuditEvent('review.approve_all', admin.email ?? admin.id, {
    count: data?.length ?? 0,
    approvedIds: (data ?? []).map((r) => r.id),
  })

  safeRevalidate()
  for (const pid of affectedProductIds) safeRevalidate(pid)
  return data?.length ?? 0
}

export async function deleteReview(reviewId: string | number): Promise<void> {
  const admin = await requireAdmin()
  const numId = Number(reviewId)
  if (!Number.isSafeInteger(numId) || numId <= 0) throw new Error('Некорректный ID отзыва')

  const supabase = getSupabaseAdmin()
  const { data } = await supabase.from('product_reviews').select('product_id, author_name, rating').eq('id', numId).maybeSingle()

  const { error } = await supabase.from('product_reviews').delete().eq('id', numId)
  if (error) throw new Error(error.message)

  await logAuditEvent('review.delete', admin.email ?? admin.id, {
    reviewId: numId,
    deletedReview: data,
  })

  if (data) safeRevalidate(data.product_id)
}

// Загрузка журнала безопасности с фильтрацией
export async function getAdminAuditLogs(limit = 100): Promise<AuditLogEntry[]> {
  await requireAdmin()
  const { data, error } = await getSupabaseAdmin()
    .from('audit_logs')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(Math.min(250, Math.max(10, limit)))

  if (error || !data) return []

  return data.map((r) => ({
    id: Number(r.id),
    action: String(r.action),
    actor: String(r.actor),
    ip: String(r.ip),
    details: (r.details as Record<string, unknown>) ?? {},
    createdAt: String(r.created_at),
  }))
}
