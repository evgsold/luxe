'use server'

import { revalidatePath } from 'next/cache'
import { calculateCdekShipping } from '@/actions/cdek'
import { sendOrderReceiptEmail } from '@/lib/mailer'
import {
  PRIVATE_ORDERS_BUCKET,
  checkOrderRateLimit,
  checkTrackRateLimit,
  computeFieldDiff,
  deleteImagesByUrls,
  generateTrackingCode,
  getSupabaseAdmin,
  logAuditEvent,
  recordOrderSubmission,
  recordTrackAttempt,
  requireAdmin,
  sanitizeText,
  signPrivateOrderImages,
  toOrder,
  uploadImages,
  verifySameOrigin,
  type DeliveryMethod,
  type Order,
  type OrderRow,
  type OrderStatus,
} from '@/lib/supabase'

const VALID_DELIVERY: DeliveryMethod[] = ['pickup', 'courier_minsk', 'post_belarus', 'cdek_russia']
const VALID_STATUS: OrderStatus[] = ['new', 'in_progress', 'ready', 'completed', 'cancelled']

function revalidateOrders() {
  try {
    revalidatePath('/admin')
    revalidatePath('/track')
    revalidatePath('/[locale]/admin', 'page')
    revalidatePath('/[locale]/track', 'page')
  } catch {
      void 0
    }
}

export interface CreateOrderResult {
  ok: boolean
  orderId?: number
  trackingCode?: string
  productName?: string
  totalPrice?: number | null
  deliveryCost?: number | null
  deliveryCurrency?: string
  emailSent?: boolean
  error?: string
}

export interface TrackedOrder {
  id: number
  trackingCode: string
  status: OrderStatus
  productName: string
  quantity: number
  totalPrice: number | null
  deliveryMethod: DeliveryMethod
  deliverySubtype: string
  deliveryCost: number | null
  deliveryCurrency: string
  colorPreference: string
  trackingNumber: string
  createdAt: string
  updatedAt: string
}

function normalizePhoneDigits(phone: string): string {
  return phone.replace(/\D/g, '')
}

function phonesMatch(stored: string, input: string): boolean {
  const a = normalizePhoneDigits(stored)
  const b = normalizePhoneDigits(input)
  if (a.length < 7 || b.length < 7) return false
  if (a === b) return true
  if (a.length >= 9 && b.length >= 9) {
    return a.slice(-9) === b.slice(-9)
  }
  return false
}

// Публичное оформление клиентом с сайта
export async function createOrder(formData: FormData): Promise<CreateOrderResult> {
  try {
    await verifySameOrigin()
  } catch {
    return { ok: false, error: 'Недопустимый источник запроса' }
  }

  if (sanitizeText(formData.get('website'), 50) !== '') {
    return { ok: true, orderId: 0, trackingCode: '' }
  }

  const rateError = await checkOrderRateLimit()
  if (rateError) {
    return { ok: false, error: rateError }
  }

  const privacyConsentRaw = String(formData.get('privacyConsent') ?? '').toLowerCase().trim()
  const hasConsent =
    privacyConsentRaw === 'on' || privacyConsentRaw === 'true' || privacyConsentRaw === '1'
  if (!hasConsent) {
    return { ok: false, error: 'Необходимо подтвердить согласие на обработку персональных данных' }
  }

  const customerName = sanitizeText(formData.get('customerName'), 100)
  const customerPhone = sanitizeText(formData.get('customerPhone'), 40)
  const customerEmail = sanitizeText(formData.get('customerEmail'), 120)
  const customerTelegram = sanitizeText(formData.get('customerTelegram'), 80)
  const deliveryMethod = sanitizeText(formData.get('deliveryMethod') || 'pickup', 30) as DeliveryMethod
  const deliverySubtypeRaw = sanitizeText(formData.get('deliverySubtype'), 40)
  const deliveryAddressRaw = sanitizeText(formData.get('deliveryAddress'), 400)
  const cdekCityName = sanitizeText(formData.get('cdekCityName'), 120)
  const cdekCityCode = Number(formData.get('cdekCityCode') ?? 0)
  const cdekTariffCode = Number(formData.get('cdekTariffCode') ?? 0)
  const colorPreference = sanitizeText(formData.get('colorPreference'), 120)
  const comment = sanitizeText(formData.get('comment'), 2000)

  const rawProductId = sanitizeText(formData.get('productId'), 40)
  const quantity = Number(formData.get('quantity') ?? 1)

  if (customerName.length < 2) {
    return { ok: false, error: 'Укажите ваше имя (минимум 2 символа)' }
  }

  const phoneDigits = (customerPhone.match(/\d/g) ?? []).length
  if (phoneDigits < 7) {
    return { ok: false, error: 'Укажите корректный номер телефона' }
  }

  if (customerEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail)) {
    return { ok: false, error: 'Укажите корректный email' }
  }

  if (!VALID_DELIVERY.includes(deliveryMethod)) {
    return { ok: false, error: 'Выберите способ доставки' }
  }

  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 100) {
    return { ok: false, error: 'Количество должно быть от 1 до 100' }
  }

  const supabase = getSupabaseAdmin()

  let productId: number | null = null
  let productName = 'Индивидуальный заказ'
  let unitPrice: number | null = null
  let itemsTotal: number | null = null

  if (rawProductId && rawProductId !== 'custom') {
    const parsedId = Number(rawProductId)
    if (!Number.isSafeInteger(parsedId) || parsedId <= 0) {
      return { ok: false, error: 'Выбран некорректный товар' }
    }

    const { data: product, error: prodErr } = await supabase
      .from('products')
      .select('id, name, price')
      .eq('id', parsedId)
      .maybeSingle()

    if (prodErr || !product) {
      return { ok: false, error: 'Выбранный товар не найден' }
    }

    productId = Number(product.id)
    productName = String(product.name)
    unitPrice = Number(product.price)
    itemsTotal = Math.round(unitPrice * quantity * 100) / 100
  } else if (comment.length < 5) {
    return {
      ok: false,
      error: 'Опишите желаемую форму или параметры для индивидуального заказа',
    }
  }

  let deliverySubtype = ''
  let deliveryAddress = deliveryAddressRaw
  let deliveryCost: number | null = null
  let deliveryCurrency = 'BYN'

  if (deliveryMethod === 'pickup') {
    deliverySubtype = 'showroom'
    deliveryAddress = 'Шоурум «Model Production», ул. Шорная, 20 (Вт–Вс 10:00–20:00)'
    deliveryCost = 0
  } else if (deliveryMethod === 'courier_minsk') {
    if (deliveryAddress.length < 5) {
      return { ok: false, error: 'Укажите адрес доставки в Минске' }
    }
    deliverySubtype = 'door'
    deliveryCost = 10
  } else if (deliveryMethod === 'post_belarus') {
    if (deliverySubtypeRaw !== 'pvz' && deliverySubtypeRaw !== 'door') {
      return { ok: false, error: 'Выберите способ почтовой доставки (ПВЗ или до двери)' }
    }
    if (deliveryAddress.length < 5) {
      return {
        ok: false,
        error:
          deliverySubtypeRaw === 'pvz'
            ? 'Укажите город, службу (Европочта / Белпочта) и отделение ПВЗ'
            : 'Укажите полный адрес доставки по Беларуси',
      }
    }
    deliverySubtype = deliverySubtypeRaw
    deliveryCost = itemsTotal !== null && itemsTotal >= 200 ? 0 : null
  } else if (deliveryMethod === 'cdek_russia') {
    if (deliverySubtypeRaw !== 'pvz' && deliverySubtypeRaw !== 'door') {
      return { ok: false, error: 'Выберите способ доставки СДЭК (до склада или до двери)' }
    }
    if (cdekCityName.length < 2) {
      return { ok: false, error: 'Укажите город доставки в России' }
    }
    if (deliveryAddress.length < 4) {
      return {
        ok: false,
        error:
          deliverySubtypeRaw === 'pvz'
            ? 'Выберите склад (ПВЗ) СДЭК или укажите его адрес'
            : 'Укажите адрес доставки до двери в России',
      }
    }

    deliverySubtype = deliverySubtypeRaw
    const cdekResult = await calculateCdekShipping({
      cityCode: Number.isSafeInteger(cdekCityCode) && cdekCityCode > 0 ? cdekCityCode : undefined,
      cityName: cdekCityName,
      subtype: deliverySubtypeRaw,
      productId,
      quantity,
    })

    const chosenTariff =
      cdekResult.tariffs.find((t) => t.tariffCode === cdekTariffCode) ?? cdekResult.tariffs[0]

    if (chosenTariff) {
      deliveryCost = chosenTariff.deliverySum
      deliveryCurrency = chosenTariff.currency
      deliveryAddress = `${cdekResult.resolvedCityName || cdekCityName} · ${deliveryAddress} (${chosenTariff.tariffName}${cdekResult.isEstimate ? ', ориентир' : ''})`
    } else {
      deliveryAddress = `${cdekCityName} · ${deliveryAddress}`
    }
  }

  const files = formData
    .getAll('files')
    .filter((f): f is File => f instanceof File && f.size > 0)

  if (files.length > 5) {
    return { ok: false, error: 'Можно прикрепить максимум 5 изображений' }
  }

  const trackingCode = generateTrackingCode()
  let uploadedRefs: string[] = []

  try {
    if (files.length > 0) {
      uploadedRefs = await uploadImages(files, 'orders', PRIVATE_ORDERS_BUCKET)
    }

    const { data: inserted, error: insertErr } = await supabase
      .from('orders')
      .insert({
        tracking_code: trackingCode,
        tracking_number: '',
        product_id: productId,
        product_name: productName,
        quantity,
        unit_price: unitPrice,
        total_price: itemsTotal,
        customer_name: customerName,
        customer_phone: customerPhone,
        customer_email: customerEmail,
        customer_telegram: customerTelegram,
        delivery_method: deliveryMethod,
        delivery_subtype: deliverySubtype,
        delivery_cost: deliveryCost,
        delivery_currency: deliveryCurrency,
        delivery_address: deliveryAddress,
        color_preference: colorPreference,
        comment,
        reference_images: uploadedRefs,
        status: 'new',
        consent_accepted: true,
        consent_at: new Date().toISOString(),
      })
      .select('id, tracking_code')
      .single()

    if (insertErr || !inserted) {
      if (uploadedRefs.length > 0) await deleteImagesByUrls(uploadedRefs).catch(() => undefined)
      const detail =
        process.env.NODE_ENV === 'development' && insertErr ? `: ${insertErr.message}` : ''
      return { ok: false, error: `Не удалось оформить заказ${detail}` }
    }

    const emailSent = await sendOrderReceiptEmail({
          orderId: Number(inserted.id),
          trackingCode: String(inserted.tracking_code ?? trackingCode),
          createdAt: new Date(),
          customerName,
          customerPhone,
          customerEmail,
          productName,
          quantity,
          unitPriceByn: unitPrice,
          itemsTotalByn: itemsTotal,
          deliveryMethod,
          deliverySubtype,
          deliveryAddress,
          deliveryCost,
          deliveryCurrency,
          colorPreference,
          comment,
        })

    await recordOrderSubmission()
    await logAuditEvent('order.create', 'customer', {
      orderId: Number(inserted.id),
      trackingCode,
      productName,
      totalPrice: itemsTotal,
      deliveryMethod,
      customerName,
      customerPhone,
    })
    revalidateOrders()

    return {
      ok: true,
      orderId: Number(inserted.id),
      trackingCode: String(inserted.tracking_code ?? trackingCode),
      productName,
      totalPrice: itemsTotal,
      deliveryCost,
      deliveryCurrency,
      emailSent,
    }
  } catch (err) {
    if (uploadedRefs.length > 0) await deleteImagesByUrls(uploadedRefs).catch(() => undefined)
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Ошибка при оформлении заказа',
    }
  }
}

// Создание заказа АДМИНИСТРАТОРОМ вручную
export async function adminCreateOrder(formData: FormData): Promise<{ ok: boolean; orderId?: number; error?: string }> {
  const admin = await requireAdmin()

  const customerName = sanitizeText(formData.get('customerName'), 100)
  const customerPhone = sanitizeText(formData.get('customerPhone'), 40)
  const customerEmail = sanitizeText(formData.get('customerEmail'), 120)
  const customerTelegram = sanitizeText(formData.get('customerTelegram'), 80)
  const deliveryMethod = sanitizeText(formData.get('deliveryMethod') || 'pickup', 30) as DeliveryMethod
  const deliverySubtype = sanitizeText(formData.get('deliverySubtype'), 40)
  const deliveryAddress = sanitizeText(formData.get('deliveryAddress'), 400)
  const colorPreference = sanitizeText(formData.get('colorPreference'), 120)
  const comment = sanitizeText(formData.get('comment'), 2000)
  const adminNote = sanitizeText(formData.get('adminNote'), 1000)
  const trackingNumber = sanitizeText(formData.get('trackingNumber'), 120)
  const status = (sanitizeText(formData.get('status'), 20) as OrderStatus) || 'new'

  const rawProductId = sanitizeText(formData.get('productId'), 40)
  const quantity = Math.max(1, Math.min(100, Number(formData.get('quantity') ?? 1)))

  if (customerName.length < 2) {
    return { ok: false, error: 'Укажите имя клиента' }
  }
  if ((customerPhone.match(/\d/g) ?? []).length < 5) {
    return { ok: false, error: 'Укажите контактный телефон клиента' }
  }

  const supabase = getSupabaseAdmin()

  let productId: number | null = null
  let productName = sanitizeText(formData.get('customProductName'), 150) || 'Индивидуальный заказ'
  let unitPrice: number | null = null
  let itemsTotal: number | null = null

  if (rawProductId && rawProductId !== 'custom') {
    const numId = Number(rawProductId)
    const { data: prod } = await supabase.from('products').select('id, name, price').eq('id', numId).maybeSingle()
    if (prod) {
      productId = Number(prod.id)
      productName = String(prod.name)
      unitPrice = Number(prod.price)
      itemsTotal = Math.round(unitPrice * quantity * 100) / 100
    }
  }

  // Возможность ручной правки суммы админом
  const manualTotalRaw = formData.get('manualTotalPrice')
  if (manualTotalRaw !== null && manualTotalRaw !== '') {
    const manualTotal = Number(manualTotalRaw)
    if (Number.isFinite(manualTotal) && manualTotal >= 0) {
      itemsTotal = Math.round(manualTotal * 100) / 100
      unitPrice = Math.round((itemsTotal / quantity) * 100) / 100
    }
  }

  const manualDeliveryCostRaw = formData.get('deliveryCost')
  const deliveryCost =
    manualDeliveryCostRaw !== null && manualDeliveryCostRaw !== ''
      ? Math.max(0, Math.round(Number(manualDeliveryCostRaw) * 100) / 100)
      : deliveryMethod === 'courier_minsk'
        ? 10
        : deliveryMethod === 'pickup'
          ? 0
          : null

  const deliveryCurrency = sanitizeText(formData.get('deliveryCurrency') || 'BYN', 10)
  const trackingCode = generateTrackingCode()

  const insertPayload = {
    tracking_code: trackingCode,
    tracking_number: trackingNumber,
    product_id: productId,
    product_name: productName,
    quantity,
    unit_price: unitPrice,
    total_price: itemsTotal,
    customer_name: customerName,
    customer_phone: customerPhone,
    customer_email: customerEmail,
    customer_telegram: customerTelegram,
    delivery_method: deliveryMethod,
    delivery_subtype: deliverySubtype || (deliveryMethod === 'pickup' ? 'showroom' : 'door'),
    delivery_cost: deliveryCost,
    delivery_currency: deliveryCurrency,
    delivery_address: deliveryAddress || (deliveryMethod === 'pickup' ? 'Самовывоз (ул. Шорная, 20)' : ''),
    color_preference: colorPreference,
    comment,
    admin_note: adminNote,
    status,
    reference_images: [],
    consent_accepted: true,
    consent_at: new Date().toISOString(),
  }

  const { data: inserted, error } = await supabase.from('orders').insert(insertPayload).select('id').single()

  if (error || !inserted) {
    return { ok: false, error: error?.message ?? 'Не удалось создать заказ' }
  }

  await logAuditEvent('order.admin_create', admin.email ?? admin.id, {
    orderId: Number(inserted.id),
    trackingCode,
    productName,
    quantity,
    totalPrice: itemsTotal,
    customerName,
    customerPhone,
    deliveryMethod,
    status,
    adminNote,
  })

  revalidateOrders()
  if (customerEmail) {
    await sendOrderReceiptEmail({
      orderId: Number(inserted.id),
      trackingCode,
      createdAt: new Date(),
      customerName,
      customerPhone,
      customerEmail,
      productName,
      quantity,
      unitPriceByn: unitPrice,
      itemsTotalByn: itemsTotal,
      deliveryMethod,
      deliverySubtype: insertPayload.delivery_subtype,
      deliveryAddress: insertPayload.delivery_address,
      deliveryCost,
      deliveryCurrency,
      colorPreference,
      comment,
    }).catch(() => undefined)
  }

  return { ok: true, orderId: Number(inserted.id) }
}

export async function trackOrder(input: {
  code?: string
  orderId?: string | number
  phone?: string
}): Promise<{ ok: boolean; order?: TrackedOrder; error?: string }> {
  const rateErr = await checkTrackRateLimit()
  if (rateErr) {
    return { ok: false, error: rateErr }
  }

  const cleanCode = sanitizeText(input.code, 30).toUpperCase()
  const cleanOrderId = Number(input.orderId)
  const cleanPhone = sanitizeText(input.phone, 40)

  const supabase = getSupabaseAdmin()

  if (cleanCode) {
    if (!/^3DF-[A-Z0-9]{6,16}$/.test(cleanCode)) {
      await recordTrackAttempt()
      return { ok: false, error: 'Заказ с таким кодом не найден.' }
    }

    const { data, error } = await supabase
      .from('orders')
      .select(
        'id, tracking_code, status, product_name, quantity, total_price, delivery_method, delivery_subtype, delivery_cost, delivery_currency, color_preference, tracking_number, created_at, updated_at'
      )
      .eq('tracking_code', cleanCode)
      .maybeSingle()

    if (error || !data) {
      await recordTrackAttempt()
      return { ok: false, error: 'Заказ с таким кодом не найден.' }
    }

    const row = data as {
      id: number
      tracking_code: string
      status: OrderStatus
      product_name: string
      quantity: number
      total_price: number | string | null
      delivery_method: DeliveryMethod
      delivery_subtype: string | null
      delivery_cost: number | string | null
      delivery_currency: string | null
      color_preference: string | null
      tracking_number: string | null
      created_at: string
      updated_at: string
    }

    return {
      ok: true,
      order: {
        id: Number(row.id),
        trackingCode: row.tracking_code,
        status: row.status,
        productName: row.product_name,
        quantity: Number(row.quantity),
        totalPrice: row.total_price !== null ? Number(row.total_price) : null,
        deliveryMethod: row.delivery_method,
        deliverySubtype: row.delivery_subtype ?? '',
        deliveryCost:
          row.delivery_cost !== null && row.delivery_cost !== undefined
            ? Number(row.delivery_cost)
            : null,
        deliveryCurrency: row.delivery_currency ?? 'BYN',
        colorPreference: row.color_preference ?? '',
        trackingNumber: row.tracking_number ?? '',
        createdAt: row.created_at,
        updatedAt: row.updated_at,
      },
    }
  }

  if (Number.isSafeInteger(cleanOrderId) && cleanOrderId > 0 && cleanPhone) {
    if (normalizePhoneDigits(cleanPhone).length < 7) {
      await recordTrackAttempt()
      return { ok: false, error: 'Введите корректный номер телефона.' }
    }

    const { data, error } = await supabase
      .from('orders')
      .select(
        'id, tracking_code, status, product_name, quantity, total_price, delivery_method, delivery_subtype, delivery_cost, delivery_currency, color_preference, tracking_number, customer_phone, created_at, updated_at'
      )
      .eq('id', cleanOrderId)
      .maybeSingle()

    if (error || !data || !phonesMatch(String(data.customer_phone ?? ''), cleanPhone)) {
      await recordTrackAttempt()
      return { ok: false, error: 'Заказ не найден. Проверьте номер заказа и телефон.' }
    }

    const row = data as {
      id: number
      tracking_code: string
      status: OrderStatus
      product_name: string
      quantity: number
      total_price: number | string | null
      delivery_method: DeliveryMethod
      delivery_subtype: string | null
      delivery_cost: number | string | null
      delivery_currency: string | null
      color_preference: string | null
      tracking_number: string | null
      created_at: string
      updated_at: string
    }

    return {
      ok: true,
      order: {
        id: Number(row.id),
        trackingCode: row.tracking_code,
        status: row.status,
        productName: row.product_name,
        quantity: Number(row.quantity),
        totalPrice: row.total_price !== null ? Number(row.total_price) : null,
        deliveryMethod: row.delivery_method,
        deliverySubtype: row.delivery_subtype ?? '',
        deliveryCost:
          row.delivery_cost !== null && row.delivery_cost !== undefined
            ? Number(row.delivery_cost)
            : null,
        deliveryCurrency: row.delivery_currency ?? 'BYN',
        colorPreference: row.color_preference ?? '',
        trackingNumber: row.tracking_number ?? '',
        createdAt: row.created_at,
        updatedAt: row.updated_at,
      },
    }
  }

  return { ok: false, error: 'Укажите код отслеживания или номер заказа и телефон.' }
}

export async function getAdminOrders(statusFilter: OrderStatus | 'all' = 'all'): Promise<{
  orders: Order[]
  counts: Record<OrderStatus | 'all', number>
}> {
  await requireAdmin()

  const { data, error } = await getSupabaseAdmin()
    .from('orders')
    .select('*')
    .order('created_at', { ascending: false })

  const emptyCounts: Record<OrderStatus | 'all', number> = {
    all: 0,
    new: 0,
    in_progress: 0,
    ready: 0,
    completed: 0,
    cancelled: 0,
  }

  if (error || !data) {
    return { orders: [], counts: emptyCounts }
  }

  const all = (data as OrderRow[]).map(toOrder)
  emptyCounts.all = all.length
  for (const o of all) {
    emptyCounts[o.status] += 1
  }

  const filtered = statusFilter === 'all' ? all : all.filter((o) => o.status === statusFilter)

  const orders = await Promise.all(
    filtered.map(async (ord) => ({
      ...ord,
      referenceImages: await signPrivateOrderImages(ord.referenceImages),
    }))
  )

  return { orders, counts: emptyCounts }
}

// Обновление статуса/заметки/трек-номера заказа С ТОЧНЫМ DIFF В ЖУРНАЛЕ
export async function updateOrderStatus(
  orderId: string | number,
  status: OrderStatus,
  adminNote?: string,
  trackingNumber?: string
): Promise<void> {
  const admin = await requireAdmin()
  const numId = Number(orderId)
  if (!Number.isSafeInteger(numId) || numId <= 0) throw new Error('Некорректный ID заказа')
  if (!VALID_STATUS.includes(status)) throw new Error('Некорректный статус заказа')

  const supabase = getSupabaseAdmin()
  const { data: existingData } = await supabase.from('orders').select('*').eq('id', numId).maybeSingle()
  if (!existingData) throw new Error('Заказ не найден')

  const existing = existingData as Record<string, unknown>

  const payload: Record<string, unknown> = { status }
  if (adminNote !== undefined) payload.admin_note = sanitizeText(adminNote, 1000)
  if (trackingNumber !== undefined) payload.tracking_number = sanitizeText(trackingNumber, 120)

  const diff = computeFieldDiff(existing, payload)

  const { error } = await supabase.from('orders').update(payload).eq('id', numId)
  if (error) throw new Error(error.message)

  await logAuditEvent('order.update', admin.email ?? admin.id, {
    orderId: numId,
    changes: diff,
  })

  revalidateOrders()
}

// Удаление заказа С СОХРАНЕНИЕМ СНИППЕТА В ЖУРНАЛЕ
export async function deleteOrder(orderId: string | number): Promise<void> {
  const admin = await requireAdmin()
  const numId = Number(orderId)
  if (!Number.isSafeInteger(numId) || numId <= 0) throw new Error('Некорректный ID заказа')

  const supabase = getSupabaseAdmin()
  const { data: existingData } = await supabase.from('orders').select('*').eq('id', numId).maybeSingle()
  if (!existingData) return

  const existing = existingData as Record<string, unknown>

  const { error } = await supabase.from('orders').delete().eq('id', numId)
  if (error) throw new Error(error.message)

  const images = (existing.reference_images as string[] | null) ?? []
  if (images.length > 0) {
    await deleteImagesByUrls(images).catch(() => undefined)
  }

  await logAuditEvent('order.delete', admin.email ?? admin.id, {
    orderId: numId,
    deletedOrder: {
      trackingCode: existing.tracking_code,
      productName: existing.product_name,
      quantity: existing.quantity,
      totalPrice: existing.total_price,
      customerName: existing.customer_name,
      customerPhone: existing.customer_phone,
    },
  })

  revalidateOrders()
}
