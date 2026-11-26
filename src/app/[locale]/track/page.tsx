import { CheckCircle2, Clock, Package, Search, ShieldCheck, Truck, XCircle } from 'lucide-react'
import { headers } from 'next/headers'
import Link from 'next/link'
import { redirect } from 'next/navigation'

import { getCurrencyPreference, getExchangeRates } from '@/actions/currency'
import { trackOrder, type TrackedOrder } from '@/actions/orders'
import { CurrencySwitcher, PriceValue } from '@/components/currency-ui'
import type { OrderStatus } from '@/lib/supabase'

export const dynamic = 'force-dynamic'

const DELIVERY_LABELS: Record<string, string> = {
  pickup: 'Самовывоз (Минск, ул. Шорная, 20)',
  courier_minsk: 'Курьерская доставка по Минску',
  post_belarus: 'Доставка по Беларуси (Европочта / Белпочта)',
  cdek_russia: 'Доставка в Россию (СДЭК)',
}

const STATUS_META: Record<
  OrderStatus,
  { title: string; desc: string; badgeClass: string; step: number }
> = {
  new: {
    title: 'Заказ принят',
    desc: 'Мы получили вашу заявку и скоро свяжемся для подтверждения деталей.',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
    step: 1,
  },
  in_progress: {
    title: 'В работе / 3D-печать',
    desc: 'Изделие изготавливается в мастерской и проходит ручную постобработку.',
    badgeClass: 'bg-[#C17B5C]/15 text-[#C17B5C] border-[#C17B5C]/40',
    step: 2,
  },
  ready: {
    title: 'Готов / Отправлен',
    desc: 'Лампа прошла проверку: ждёт вас в шоуруме или уже передана в службу доставки.',
    badgeClass: 'bg-sky-50 text-sky-800 border-sky-200',
    step: 3,
  },
  completed: {
    title: 'Выдан / Завершён',
    desc: 'Заказ успешно получен. Спасибо, что выбрали 3d fabriq!',
    badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    step: 4,
  },
  cancelled: {
    title: 'Отменён',
    desc: 'Заказ был отменён. Если есть вопросы — напишите нам в Telegram @ViBo_30.',
    badgeClass: 'bg-red-50 text-red-700 border-red-200',
    step: 0,
  },
}

const STEPS = [
  { step: 1, label: 'Принят', icon: Clock },
  { step: 2, label: '3D-печать', icon: Package },
  { step: 3, label: 'Готов / В пути', icon: Truck },
  { step: 4, label: 'Получен', icon: CheckCircle2 },
]

async function getLocaleTrackPath(formData?: FormData): Promise<string> {
  const fromForm = String(formData?.get('locale') ?? '').replace(/[^a-zA-Z-]/g, '')
  if (fromForm) return `/${fromForm}/track`

  const hdrs = await headers()
  const intlLocale = hdrs.get('x-next-intl-locale')?.replace(/[^a-zA-Z-]/g, '')
  if (intlLocale) return `/${intlLocale}/track`

  const referer = hdrs.get('referer')
  if (referer) {
    try {
      const match = new URL(referer).pathname.match(/^\/([a-zA-Z-]+)\/track\b/)
      if (match) return `/${match[1]}/track`
    } catch {
      // Игнорируем некорректный referer
    }
  }
  return '/track'
}

export default async function TrackOrderPage({
  params = {},
  searchParams = {},
}: {
  params?: { locale?: string }
  searchParams?: { code?: string; error?: string }
}) {
  const { locale } = params
  const sp = searchParams
  const safeLocale = locale?.replace(/[^a-zA-Z-]/g, '') || ''
  const trackBase = safeLocale ? `/${safeLocale}/track` : '/track'
  const homeHref = safeLocale ? `/${safeLocale}` : '/'
  const contactHref = safeLocale ? `/${safeLocale}/contact` : '/contact'

  const [currency, ratesData] = await Promise.all([
    getCurrencyPreference(),
    getExchangeRates(),
  ])

  let trackedOrder: TrackedOrder | undefined
  let lookupError = sp.error || ''

  if (sp.code) {
    const res = await trackOrder({ code: sp.code })
    if (res.ok && res.order) {
      trackedOrder = res.order
    } else if (!lookupError) {
      lookupError = res.error ?? 'Заказ не найден.'
    }
  }

  async function findByPhoneAction(formData: FormData) {
    'use server'
    const base = await getLocaleTrackPath(formData)
    const orderId = String(formData.get('orderId') ?? '').trim()
    const phone = String(formData.get('phone') ?? '').trim()

    const res = await trackOrder({ orderId, phone })
    if (!res.ok || !res.order) {
      redirect(`${base}?error=${encodeURIComponent(res.error ?? 'Заказ не найден')}`)
    }
    redirect(`${base}?code=${encodeURIComponent(res.order.trackingCode)}`)
  }

  const meta = trackedOrder ? STATUS_META[trackedOrder.status] : null

  return (
    <main className="min-h-screen bg-[#FAF7F2] text-[#2C2416] pb-20 selection:bg-[#C17B5C]/20">
      <div className="pt-4 pb-4 sm:pt-8 sm:pb-6 px-4 sm:px-8 lg:px-16 max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-3">
        <nav className="text-[11px] sm:text-xs uppercase tracking-wider text-[#8C7E72] font-mono">
          <Link href={homeHref} className="hover:text-[#C17B5C] transition-colors">
            Главная
          </Link>
          <span className="mx-2 text-[#8C7E72]/50">/</span>
          <span className="text-[#2C2416]">Отслеживание заказа</span>
        </nav>

        <CurrencySwitcher initialCurrency={currency} initialRates={ratesData} compact />
      </div>

      <section className="px-4 sm:px-8 lg:px-16 max-w-5xl mx-auto space-y-6 sm:space-y-8">
        <div className="space-y-2.5">
          <span className="text-xs uppercase tracking-[0.2em] text-[#C17B5C] block font-mono font-medium">
            Статус изготовления и доставки
          </span>
          <h1 className="text-3xl sm:text-5xl font-light font-serif leading-tight">
            Отследить <span className="italic text-[#C17B5C]">ваш заказ</span>
          </h1>
          <p className="text-sm sm:text-base text-[#6B5D4F] max-w-2xl">
            Введите код отслеживания из подтверждения заказа (вида{' '}
            <span className="font-mono">3DF-...</span>) или найдите заказ по номеру и телефону.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6">
          <form
            method="GET"
            action={trackBase}
            className="bg-white/75 border border-[#E8DCC8] rounded-2xl p-5 sm:p-6 space-y-4"
          >
            <h2 className="text-lg font-serif font-medium">По коду отслеживания</h2>
            <div>
              <label
                htmlFor="track-code"
                className="block text-xs uppercase tracking-[0.15em] text-[#8C7E72] mb-2 font-mono"
              >
                Код заказа
              </label>
              <input
                id="track-code"
                name="code"
                type="text"
                required
                defaultValue={sp.code ?? ''}
                placeholder="3DF-7K9M2P4X"
                className="w-full min-h-[48px] px-4 py-3 bg-[#FAF7F2]/70 border border-[#E8DCC8] rounded-xl text-base sm:text-sm font-mono uppercase focus:outline-none focus:border-[#2C2416]"
              />
            </div>
            <button
              type="submit"
              className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 py-3 px-6 rounded-full bg-[#2C2416] hover:bg-[#C17B5C] text-[#FAF7F2] text-xs uppercase tracking-wider font-medium transition-colors"
            >
              <Search className="w-4 h-4" />
              <span>Найти по коду</span>
            </button>
          </form>

          <form
            action={findByPhoneAction}
            className="bg-white/75 border border-[#E8DCC8] rounded-2xl p-5 sm:p-6 space-y-4"
          >
            <input type="hidden" name="locale" value={safeLocale} />
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-lg font-serif font-medium">По номеру и телефону</h2>
              <ShieldCheck className="w-4 h-4 text-[#C17B5C]" />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label
                  htmlFor="track-id"
                  className="block text-xs uppercase tracking-[0.15em] text-[#8C7E72] mb-2 font-mono"
                >
                  № заказа *
                </label>
                <input
                  id="track-id"
                  name="orderId"
                  type="number"
                  inputMode="numeric"
                  min={1}
                  required
                  placeholder="15"
                  className="w-full min-h-[48px] px-3.5 py-3 bg-[#FAF7F2]/70 border border-[#E8DCC8] rounded-xl text-base sm:text-sm focus:outline-none focus:border-[#2C2416]"
                />
              </div>

              <div className="sm:col-span-2">
                <label
                  htmlFor="track-phone"
                  className="block text-xs uppercase tracking-[0.15em] text-[#8C7E72] mb-2 font-mono"
                >
                  Телефон из заказа *
                </label>
                <input
                  id="track-phone"
                  name="phone"
                  type="tel"
                  inputMode="tel"
                  required
                  placeholder="+375 (29) 000-00-00"
                  className="w-full min-h-[48px] px-3.5 py-3 bg-[#FAF7F2]/70 border border-[#E8DCC8] rounded-xl text-base sm:text-sm focus:outline-none focus:border-[#2C2416]"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 py-3 px-6 rounded-full border border-[#2C2416] text-[#2C2416] hover:bg-[#2C2416] hover:text-[#FAF7F2] text-xs uppercase tracking-wider font-medium transition-colors"
            >
              <Search className="w-4 h-4" />
              <span>Проверить статус</span>
            </button>
          </form>
        </div>

        {lookupError && !trackedOrder && (
          <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-sm">
            {lookupError}
          </div>
        )}

        {trackedOrder && meta && (
          <div className="bg-white/85 border border-[#E8DCC8] rounded-2xl p-5 sm:p-8 shadow-sm space-y-6">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E8DCC8]/70 pb-5">
              <div>
                <div className="flex flex-wrap items-center gap-2.5 text-xs font-mono text-[#8C7E72] mb-1">
                  <span>Заказ #{trackedOrder.id}</span>
                  <span>·</span>
                  <span className="text-[#2C2416] font-semibold">{trackedOrder.trackingCode}</span>
                </div>
                <h2 className="text-2xl sm:text-3xl font-serif font-light">
                  {trackedOrder.productName} × {trackedOrder.quantity}
                </h2>
              </div>

              <span
                className={`px-3.5 py-1.5 rounded-full text-xs font-medium border ${meta.badgeClass}`}
              >
                {meta.title}
              </span>
            </div>

            {trackedOrder.status === 'cancelled' ? (
              <div className="p-4 rounded-xl bg-red-50/70 border border-red-200 flex items-center gap-3 text-sm text-red-800">
                <XCircle className="w-5 h-5 flex-shrink-0" />
                <span>{meta.desc}</span>
              </div>
            ) : (
              <div className="space-y-4">
                <p className="text-sm text-[#6B5D4F]">{meta.desc}</p>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {STEPS.map((s) => {
                    const Icon = s.icon
                    const done = meta.step >= s.step
                    const current = meta.step === s.step
                    return (
                      <div
                        key={s.step}
                        className={`p-3.5 rounded-xl border transition-colors ${
                          current
                            ? 'bg-[#2C2416] text-[#FAF7F2] border-[#2C2416]'
                            : done
                              ? 'bg-[#FAF7F2] text-[#2C2416] border-[#C17B5C]/60'
                              : 'bg-white/50 text-[#8C7E72] border-[#E8DCC8]/70'
                        }`}
                      >
                        <Icon
                          className={`w-4 h-4 mb-2 ${
                            current ? 'text-[#C17B5C]' : done ? 'text-[#C17B5C]' : 'text-[#8C7E72]'
                          }`}
                        />
                        <div className="text-xs font-medium">{s.label}</div>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}

            {trackedOrder.trackingNumber && (
              <div className="p-4 rounded-xl bg-[#FAF7F2] border border-[#C17B5C]/40 flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs uppercase tracking-wider text-[#8C7E72] font-mono">
                  Трек-номер отправления
                </span>
                <span className="text-base font-mono font-semibold text-[#2C2416] select-all">
                  {trackedOrder.trackingNumber}
                </span>
              </div>
            )}

            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm border-t border-[#E8DCC8]/70 pt-5">
              <div>
                <dt className="text-xs text-[#8C7E72] font-mono uppercase">Способ получения</dt>
                <dd className="mt-1 font-medium">
                  {DELIVERY_LABELS[trackedOrder.deliveryMethod] ?? trackedOrder.deliveryMethod}
                  {trackedOrder.deliverySubtype === 'pvz'
                    ? ' (до ПВЗ)'
                    : trackedOrder.deliverySubtype === 'door'
                      ? ' (до двери)'
                      : ''}
                </dd>
              </div>

              <div>
                <dt className="text-xs text-[#8C7E72] font-mono uppercase">Стоимость</dt>
                <dd className="mt-1 font-medium">
                  {trackedOrder.totalPrice !== null ? (
                    <PriceValue
                      amount={trackedOrder.totalPrice}
                      initialCurrency={currency}
                      initialRates={ratesData}
                      showBynNote
                    />
                  ) : (
                    'По согласованию'
                  )}
                  {trackedOrder.deliveryCost !== null &&
                    (trackedOrder.deliveryCost === 0 ? (
                      ' · доставка бесплатно'
                    ) : (
                      <>
                        {' + доставка '}
                        <PriceValue
                          amount={trackedOrder.deliveryCost}
                          fromCurrency={trackedOrder.deliveryCurrency}
                          initialCurrency={currency}
                          initialRates={ratesData}
                        />
                      </>
                    ))}
                </dd>
              </div>

              {trackedOrder.colorPreference && (
                <div>
                  <dt className="text-xs text-[#8C7E72] font-mono uppercase">Цвет / оттенок</dt>
                  <dd className="mt-1 font-medium">{trackedOrder.colorPreference}</dd>
                </div>
              )}

              <div>
                <dt className="text-xs text-[#8C7E72] font-mono uppercase">Дата оформления</dt>
                <dd className="mt-1 font-mono text-xs">
                  {new Date(trackedOrder.createdAt).toLocaleString('ru-RU')}
                </dd>
              </div>
            </dl>

            <div className="pt-3 border-t border-[#E8DCC8]/60 flex flex-wrap items-center justify-between gap-3 text-xs text-[#6B5D4F]">
              <span>Есть вопросы по заказу? Напишите в Telegram @ViBo_30</span>
              <Link href={contactHref} className="underline hover:text-[#C17B5C]">
                Оформить ещё один заказ →
              </Link>
            </div>
          </div>
        )}
      </section>
    </main>
  )
}
