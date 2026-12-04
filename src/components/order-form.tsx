"use client"

import type React from "react"
import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import {
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  Info,
  Instagram,
  LayoutGrid,
  MapPin,
  Minus,
  Paperclip,
  Phone,
  Plus,
  Sparkles,
  Truck,
  Upload,
  X,
} from "lucide-react"
import {
  calculateCdekShipping,
  searchCdekCities,
  type CdekCalcResponse,
  type CdekCity,
} from "@/actions/cdek"
import { getCurrencyPreference, getExchangeRates } from "@/actions/currency"
import { createOrder } from "@/actions/orders"
import {
  CURRENCY_EVENT,
  CurrencySwitcher,
  type CurrencyEventDetail,
} from "@/components/currency-ui"
import {
  DEFAULT_RATES,
  FALLBACK_RATES_DATA,
  convertCurrency,
  formatMoney,
  type CurrencyCode,
  type CurrencyRatesData,
} from "@/lib/currency"
import { LEGAL_INFO } from "@/lib/legal"
import type { DeliveryMethod } from "@/lib/supabase"
import type { Product } from "@/types/data"

function TelegramIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z" />
    </svg>
  )
}

interface DeliveryInfoItem {
  value: DeliveryMethod
  title: string
  shortBadge: string
  details: Array<{ label: string; text: string }>
}

const POPULAR_RU_CITIES = [
  "Москва",
  "Санкт-Петербург",
  "Казань",
  "Екатеринбург",
  "Новосибирск",
  "Краснодар",
]

interface SimpleOption {
  value: string
  label: string
  hint?: string
}

function CustomDropdown({
  label,
  value,
  options,
  onChange,
  placeholder = "Выберите...",
}: {
  label: string
  value: string
  options: SimpleOption[]
  onChange: (val: string) => void
  placeholder?: string
}) {
  const [open, setOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false)
    }
    document.addEventListener("mousedown", handleOutside)
    document.addEventListener("keydown", handleKey)
    return () => {
      document.removeEventListener("mousedown", handleOutside)
      document.removeEventListener("keydown", handleKey)
    }
  }, [])

  const current = options.find((o) => o.value === value)

  return (
    <div ref={containerRef} className="relative">
      <span className="block text-xs uppercase tracking-[0.15em] text-[#8C7E72] mb-2 font-mono">
        {label}
      </span>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="w-full min-h-[48px] flex items-center justify-between gap-3 px-4 py-3 bg-[#FAF7F2]/70 hover:bg-white border border-[#E8DCC8] hover:border-[#2C2416] rounded-xl text-base sm:text-sm text-[#2C2416] transition-colors text-left touch-manipulation"
      >
        <span className="truncate font-medium">
          {current ? current.label : <span className="text-[#8C7E72]">{placeholder}</span>}
        </span>
        <ChevronDown
          className={`w-4 h-4 text-[#8C7E72] flex-shrink-0 transition-transform duration-200 ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {open && (
        <div className="absolute left-0 right-0 mt-2 z-40 bg-white border border-[#E8DCC8] rounded-xl shadow-xl overflow-hidden max-h-[55vh] overflow-y-auto divide-y divide-[#E8DCC8]/40">
          {options.map((opt) => {
            const active = opt.value === value
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => {
                  onChange(opt.value)
                  setOpen(false)
                }}
                className={`w-full min-h-[48px] px-4 py-3 text-left flex items-center justify-between gap-3 text-sm transition-colors touch-manipulation ${
                  active
                    ? "bg-[#FAF7F2] text-[#2C2416] font-medium"
                    : "hover:bg-[#FAF7F2]/70 text-[#2C2416]"
                }`}
              >
                <div className="min-w-0">
                  <div className="truncate">{opt.label}</div>
                  {opt.hint && <div className="text-[11px] text-[#8C7E72] truncate">{opt.hint}</div>}
                </div>
                {active && <Check className="w-4 h-4 text-[#C17B5C] flex-shrink-0" />}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}

function QuantityStepper({
  value,
  onChange,
}: {
  value: number
  onChange: (next: number) => void
}) {
  return (
    <div className="inline-flex items-center border border-[#E8DCC8] bg-white rounded-xl overflow-hidden h-[48px]">
      <button
        type="button"
        aria-label="Уменьшить количество"
        onClick={() => onChange(Math.max(1, value - 1))}
        className="w-10 h-full flex items-center justify-center text-[#6B5D4F] hover:bg-[#FAF7F2] active:bg-[#E8DCC8]/40 transition-colors touch-manipulation"
      >
        <Minus className="w-3.5 h-3.5" />
      </button>
      <input
        id="quantity"
        name="quantity"
        type="number"
        inputMode="numeric"
        min={1}
        max={100}
        required
        value={value}
        onChange={(e) => onChange(Math.max(1, Math.min(100, Number(e.target.value) || 1)))}
        className="w-12 h-full text-center text-base sm:text-sm font-medium bg-transparent text-[#2C2416] focus:outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
      />
      <button
        type="button"
        aria-label="Увеличить количество"
        onClick={() => onChange(Math.min(100, value + 1))}
        className="w-10 h-full flex items-center justify-center text-[#6B5D4F] hover:bg-[#FAF7F2] active:bg-[#E8DCC8]/40 transition-colors touch-manipulation"
      >
        <Plus className="w-3.5 h-3.5" />
      </button>
    </div>
  )
}

interface AttachedFile {
  id: string
  file: File
  previewUrl: string | null
}

interface OrderFormProps {
  products: Product[]
  initialProductId?: number
  initialTab?: "catalog" | "custom"
  initialCurrency?: CurrencyCode
  initialRates?: CurrencyRatesData
  homeHref: string
  catalogHref: string
}

export default function OrderForm({
  products,
  initialProductId,
  initialTab,
  initialCurrency,
  initialRates,
  homeHref,
  catalogHref,
}: OrderFormProps) {
  const trackHref = catalogHref.replace(/\/catalog$/, "/track")
  const privacyHref = catalogHref.replace(/\/catalog$/, "/privacy")
  const offerHref = catalogHref.replace(/\/catalog$/, "/offer")

  const [activeCurrency, setActiveCurrency] = useState<CurrencyCode>(initialCurrency ?? "BYN")
  const [activeRates, setActiveRates] = useState<CurrencyRatesData>(
    initialRates ?? FALLBACK_RATES_DATA
  )

  const initialProduct = initialProductId
    ? products.find((p) => p.id === initialProductId)
    : undefined

  const [orderTab, setOrderTab] = useState<"catalog" | "custom">(
    initialProduct
      ? "catalog"
      : initialTab === "custom" || products.length === 0
        ? "custom"
        : "catalog"
  )

  const [selectedProductId, setSelectedProductId] = useState<string>(
    initialProduct ? String(initialProduct.id) : products[0] ? String(products[0].id) : ""
  )
  const [isChangingModel, setIsChangingModel] = useState<boolean>(!initialProduct)
  const [modelMenuOpen, setModelMenuOpen] = useState(false)
  const modelMenuRef = useRef<HTMLDivElement>(null)

  const [quantity, setQuantity] = useState<number>(1)

  const [deliveryMethod, setDeliveryMethod] = useState<DeliveryMethod>("pickup")
  const [deliveryOpen, setDeliveryOpen] = useState(false)
  const [hoveredDelivery, setHoveredDelivery] = useState<DeliveryMethod>("pickup")
  const deliveryRef = useRef<HTMLDivElement>(null)

  const [postSubtype, setPostSubtype] = useState<"pvz" | "door">("pvz")
  const [cdekSubtype, setCdekSubtype] = useState<"pvz" | "door">("pvz")

  const [cdekCityInput, setCdekCityInput] = useState("Москва")
  const [cdekCities, setCdekCities] = useState<CdekCity[]>([])
  const [cdekCitySuggestionsOpen, setCdekCitySuggestionsOpen] = useState(false)
  const [selectedCdekCity, setSelectedCdekCity] = useState<CdekCity>({
    code: 0,
    city: "Москва",
    region: "Москва",
  })
  const [cdekCalc, setCdekCalc] = useState<CdekCalcResponse | null>(null)
  const [cdekLoading, setCdekLoading] = useState(false)
  const [selectedTariffCode, setSelectedTariffCode] = useState<string>("")
  const [selectedPvzAddress, setSelectedPvzAddress] = useState<string>("")

  const [attachedFiles, setAttachedFiles] = useState<AttachedFile[]>([])
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [copied, setCopied] = useState(false)
  const [copiedCode, setCopiedCode] = useState(false)
  const [errorMsg, setErrorMsg] = useState("")
  const [createdOrder, setCreatedOrder] = useState<{
    orderId: number
    trackingCode: string
    productName: string
    totalPrice: number | null
    deliveryCost: number | null
    deliveryCurrency: string
  } | null>(null)

  const fileInputRef = useRef<HTMLInputElement>(null)
  const attachedRef = useRef<AttachedFile[]>([])
  attachedRef.current = attachedFiles

  const safeRates = activeRates?.rates ?? DEFAULT_RATES

  const fmtByn = (byn: number) =>
    formatMoney(convertCurrency(byn, "BYN", activeCurrency, safeRates), activeCurrency)

  const fmtFrom = (val: number, fromCur: string) =>
    formatMoney(convertCurrency(val, fromCur, activeCurrency, safeRates), activeCurrency)

  useEffect(() => {
    if (initialCurrency) setActiveCurrency(initialCurrency)
  }, [initialCurrency])

  useEffect(() => {
    if (initialRates) {
      setActiveRates(initialRates)
      return
    }
    Promise.all([getCurrencyPreference(), getExchangeRates()])
      .then(([cur, rates]) => {
        setActiveCurrency(cur)
        setActiveRates(rates)
      })
      .catch(() => undefined)
  }, [initialRates])

  useEffect(() => {
    const handleSync = (e: Event) => {
      const detail = (e as CustomEvent<CurrencyEventDetail>).detail
      if (detail) {
        setActiveCurrency(detail.currency)
        setActiveRates(detail.ratesData)
      }
    }
    window.addEventListener(CURRENCY_EVENT, handleSync)
    return () => window.removeEventListener(CURRENCY_EVENT, handleSync)
  }, [])

  useEffect(() => {
    return () => {
      attachedRef.current.forEach((item) => {
        if (item.previewUrl) URL.revokeObjectURL(item.previewUrl)
      })
    }
  }, [])

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      const target = e.target as Node
      if (deliveryRef.current && !deliveryRef.current.contains(target)) {
        setDeliveryOpen(false)
      }
      if (modelMenuRef.current && !modelMenuRef.current.contains(target)) {
        setModelMenuOpen(false)
      }
    }
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setDeliveryOpen(false)
        setModelMenuOpen(false)
        setCdekCitySuggestionsOpen(false)
      }
    }
    document.addEventListener("mousedown", handleOutside)
    document.addEventListener("keydown", handleKey)
    return () => {
      document.removeEventListener("mousedown", handleOutside)
      document.removeEventListener("keydown", handleKey)
    }
  }, [])

  const selectedProduct =
    orderTab === "catalog" && selectedProductId
      ? products.find((p) => String(p.id) === selectedProductId)
      : undefined

  const itemsTotal = selectedProduct
    ? Math.round(selectedProduct.price * quantity * 100) / 100
    : null

  useEffect(() => {
    if (deliveryMethod !== "cdek_russia") return
    const cityName = selectedCdekCity.city.trim()
    if (cityName.length < 2) return

    let cancelled = false
    setCdekLoading(true)

    calculateCdekShipping({
      cityCode: selectedCdekCity.code > 0 ? selectedCdekCity.code : undefined,
      cityName,
      subtype: cdekSubtype,
      productId: selectedProduct ? selectedProduct.id : null,
      quantity,
    }).then((res) => {
      if (cancelled) return
      setCdekCalc(res)
      setCdekLoading(false)
      if (res.tariffs.length > 0) {
        setSelectedTariffCode((prev) =>
          res.tariffs.some((t) => String(t.tariffCode) === prev)
            ? prev
            : String(res.tariffs[0].tariffCode)
        )
      } else {
        setSelectedTariffCode("")
      }
      if (res.pvzList.length > 0) {
        setSelectedPvzAddress((prev) =>
          res.pvzList.some((p) => `${p.name} — ${p.address}` === prev)
            ? prev
            : `${res.pvzList[0].name} — ${res.pvzList[0].address}`
        )
      } else {
        setSelectedPvzAddress("")
      }
    })

    return () => {
      cancelled = true
    }
  }, [deliveryMethod, selectedCdekCity, cdekSubtype, selectedProduct, quantity])

  useEffect(() => {
    if (deliveryMethod !== "cdek_russia" || !cdekCitySuggestionsOpen) return
    const timer = setTimeout(() => {
      searchCdekCities(cdekCityInput).then((list) => setCdekCities(list))
    }, 250)
    return () => clearTimeout(timer)
  }, [cdekCityInput, deliveryMethod, cdekCitySuggestionsOpen])

  const activeCdekTariff =
    cdekCalc?.tariffs.find((t) => String(t.tariffCode) === selectedTariffCode) ??
    cdekCalc?.tariffs[0]

  const deliveryOptions: DeliveryInfoItem[] = [
    {
      value: "pickup",
      title: "Самовывоз (Минск)",
      shortBadge: "Бесплатно",
      details: [
        { label: "Где", text: "Шоурум «Model Production» (ул. Шорная, 20)." },
        { label: "Стоимость", text: "Бесплатно." },
        { label: "Время", text: "Вторник — Воскресенье с 10:00 до 20:00 (Понедельник — выходной)." },
      ],
    },
    {
      value: "courier_minsk",
      title: "Курьерская доставка по Минску",
      shortBadge: fmtByn(10),
      details: [
        {
          label: "Стоимость",
          text: `Фиксированная — ${fmtByn(10)}${activeCurrency !== "BYN" ? " (10 BYN)" : ""}.`,
        },
        { label: "Сроки", text: "1–2 дня с момента готовности лампы." },
      ],
    },
    {
      value: "post_belarus",
      title: "Доставка по Беларуси (Европочта / Белпочта)",
      shortBadge: `От ${fmtByn(200)} — 0`,
      details: [
        { label: "Способы", text: "До отделения (ПВЗ) или до двери курьером почты." },
        { label: "Стоимость", text: "По тарифам почтовых служб (оплачивает покупатель)." },
        {
          label: "Бесплатная доставка",
          text: `Бесплатно по всей Беларуси при заказе от ${fmtByn(200)}${
            activeCurrency !== "BYN" ? " (200 BYN)" : ""
          }.`,
        },
        { label: "Сроки", text: "2–4 рабочих дня с момента отправки." },
      ],
    },
    {
      value: "cdek_russia",
      title: "Доставка в Россию (СДЭК)",
      shortBadge: activeCdekTariff
        ? fmtFrom(activeCdekTariff.deliverySum, activeCdekTariff.currency)
        : "Расчёт онлайн",
      details: [
        { label: "Способы", text: "До склада СДЭК или до двери." },
        {
          label: "Стоимость",
          text: "По тарифам компании СДЭК за счёт покупателя (расчёт ниже на сайте).",
        },
      ],
    },
  ]

  const selectedDeliveryInfo =
    deliveryOptions.find((o) => o.value === deliveryMethod) ?? deliveryOptions[0]
  const hoveredDeliveryInfo =
    deliveryOptions.find((o) => o.value === hoveredDelivery) ?? selectedDeliveryInfo

  const isFreeBelarusPost =
    deliveryMethod === "post_belarus" && itemsTotal !== null && itemsTotal >= 200

  const copyPhone = () => {
    navigator.clipboard.writeText("+375259256239").then(
      () => {
        setCopied(true)
        setTimeout(() => setCopied(false), 2000)
      },
      () => undefined
    )
  }

  const copyTrackingCode = (code: string) => {
    navigator.clipboard.writeText(code).then(
      () => {
        setCopiedCode(true)
        setTimeout(() => setCopiedCode(false), 2000)
      },
      () => undefined
    )
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const incoming = e.target.files ? Array.from(e.target.files) : []
    if (incoming.length === 0) return

    const nextItems: AttachedFile[] = incoming
      .filter((f) => f.type.startsWith("image/"))
      .slice(0, Math.max(0, 5 - attachedFiles.length))
      .map((file, idx) => ({
        id: `${Date.now()}-${idx}-${file.name}`,
        file,
        previewUrl: URL.createObjectURL(file),
      }))

    if (nextItems.length < incoming.length) {
      setErrorMsg("Прикреплять можно до 5 изображений (JPEG, PNG, WebP, AVIF, GIF).")
    } else {
      setErrorMsg("")
    }

    setAttachedFiles((prev) => [...prev, ...nextItems].slice(0, 5))
    if (fileInputRef.current) fileInputRef.current.value = ""
  }

  const removeFile = (id: string) => {
    setAttachedFiles((prev) => {
      const target = prev.find((f) => f.id === id)
      if (target?.previewUrl) URL.revokeObjectURL(target.previewUrl)
      return prev.filter((f) => f.id !== id)
    })
  }

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setIsSubmitting(true)
    setErrorMsg("")

    const form = e.currentTarget
    const formData = new FormData(form)

    formData.delete("files")
    formData.set("deliveryMethod", deliveryMethod)

    if (deliveryMethod === "post_belarus") {
      formData.set("deliverySubtype", postSubtype)
    } else if (deliveryMethod === "cdek_russia") {
      formData.set("deliverySubtype", cdekSubtype)
      formData.set("cdekCityName", cdekCalc?.resolvedCityName || selectedCdekCity.city)
      formData.set(
        "cdekCityCode",
        String(cdekCalc?.resolvedCityCode || selectedCdekCity.code || 0)
      )
      if (activeCdekTariff) {
        formData.set("cdekTariffCode", String(activeCdekTariff.tariffCode))
      }
      if (cdekSubtype === "pvz" && selectedPvzAddress) {
        formData.set("deliveryAddress", selectedPvzAddress)
      }
    }

    if (orderTab === "custom") {
      formData.set("productId", "custom")
      const dims = String(formData.get("customDimensions") ?? "").trim()
      const rawComment = String(formData.get("comment") ?? "").trim()
      if (dims) {
        formData.set(
          "comment",
          `Желаемые размеры: ${dims}${rawComment ? `\n\n${rawComment}` : ""}`
        )
      }
      attachedFiles.forEach((item) => {
        formData.append("files", item.file)
      })
    } else if (selectedProduct) {
      formData.set("productId", String(selectedProduct.id))
    }

    formData.delete("customDimensions")

    const res = await createOrder(formData)

    if (res.ok) {
      attachedFiles.forEach((item) => {
        if (item.previewUrl) URL.revokeObjectURL(item.previewUrl)
      })
      setAttachedFiles([])
      form.reset()
      setQuantity(1)
      setCreatedOrder({
        orderId: res.orderId ?? 0,
        trackingCode: res.trackingCode ?? "",
        productName: res.productName ?? "Заказ",
        totalPrice: res.totalPrice ?? null,
        deliveryCost: res.deliveryCost ?? null,
        deliveryCurrency: res.deliveryCurrency ?? "BYN",
      })
    } else {
      setErrorMsg(res.error ?? "Не удалось оформить заказ")
    }

    setIsSubmitting(false)
  }

  const renderSummaryLine = () => {
    if (orderTab === "custom") {
      if (deliveryMethod === "pickup") return `По эскизу · Самовывоз (${fmtByn(0)})`
      if (deliveryMethod === "courier_minsk") return `По эскизу + курьер (${fmtByn(10)})`
      if (deliveryMethod === "cdek_russia" && activeCdekTariff) {
        return `По эскизу + СДЭК ${cdekCalc?.isEstimate ? "~" : ""}${fmtFrom(
          activeCdekTariff.deliverySum,
          activeCdekTariff.currency
        )}`
      }
      return "Рассчитаем по эскизу"
    }

    if (itemsTotal === null) return "—"
    if (deliveryMethod === "pickup" || isFreeBelarusPost) {
      return fmtByn(itemsTotal)
    }
    if (deliveryMethod === "courier_minsk") {
      return fmtByn(itemsTotal + 10)
    }
    if (deliveryMethod === "cdek_russia" && activeCdekTariff) {
      const deliveryInByn = convertCurrency(
        activeCdekTariff.deliverySum,
        activeCdekTariff.currency,
        "BYN",
        safeRates
      )
      return `${cdekCalc?.isEstimate ? "~" : ""}${fmtByn(itemsTotal + deliveryInByn)}`
    }
    return `${fmtByn(itemsTotal)} + почта`
  }

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#2C2416] selection:bg-[#C17B5C]/20 selection:text-[#2C2416]">
      {/* Шапка: хлебные крошки, трекинг, валюта */}
      <div className="pt-4 pb-4 sm:pt-8 sm:pb-8 px-4 sm:px-8 lg:px-16 max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
        <nav className="text-[11px] sm:text-xs uppercase tracking-wider text-[#8C7E72] font-mono">
          <Link href={homeHref} className="hover:text-[#C17B5C] transition-colors padding-[0px]">
            Главная
          </Link>
          <span className="mx-2 text-[#8C7E72]/50">/</span>
          <span className="text-[#2C2416]">Заказ</span>
        </nav>

        <div className="flex items-center gap-3">
          <Link
            href={trackHref}
            className="text-[11px] sm:text-xs flex items-center uppercase tracking-wider text-[#6B5D4F] hover:text-[#C17B5C] font-mono underline transition-colors"
          >
            Отследить заказ
          </Link>
          
        </div>
      </div>

      <section className="px-4 sm:px-8 lg:px-16 pb-16 sm:pb-24">
        <div className="container mx-auto max-w-7xl">
          {/* Grid с mobile-first порядком: Заголовок -> Форма -> Быстрая связь */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-x-14 lg:gap-y-8 items-start">
            {/* Блок 1: Заголовок и превью товара на ПК */}
            <div className="lg:col-span-5 lg:col-start-1 space-y-5">
              <div>
                <span className="text-[11px] sm:text-xs uppercase tracking-[0.2em] text-[#C17B5C] block mb-2 font-mono font-medium">
                  {orderTab === "custom" ? "Индивидуальный заказ" : "Оформление заказа"}
                </span>
                <h1 className="text-3xl sm:text-5xl font-light font-serif text-[#2C2416] leading-[1.1] mb-3 sm:mb-4">
                  {orderTab === "catalog" && selectedProduct ? (
                    <>
                      Заказать{" "}
                      <span className="italic text-[#C17B5C]">{selectedProduct.name}</span>
                    </>
                  ) : (
                    <>
                      Оформить заказ{" "}
                      <span className="italic text-[#C17B5C]">в мастерской</span>
                    </>
                  )}
                </h1>
                <p className="text-sm sm:text-base text-[#6B5D4F] leading-relaxed font-sans max-w-md">
                  {orderTab === "custom"
                    ? "Пришлите эскиз, фото или опишите идею — мы подготовим макет и рассчитаем стоимость."
                    : "Укажите контакты и удобный способ получения — мы свяжемся и подтвердим детали."}
                </p>
              </div>

              {/* Превью на десктопе (на мобильных дублировать не нужно, карточка уже внутри формы) */}
              {orderTab === "catalog" && selectedProduct ? (
                <div className="hidden lg:flex p-4 bg-white/80 border border-[#E8DCC8] rounded-2xl items-center gap-4">
                  <div className="w-20 h-20 rounded-xl overflow-hidden bg-[#F4EFEA] border border-[#E8DCC8]/70 flex-shrink-0">
                    <img
                      src={selectedProduct.images[0] || "/placeholder.svg"}
                      alt={selectedProduct.name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <span className="text-[10px] uppercase tracking-wider text-[#8C7E72] font-mono block">
                      Выбранная модель
                    </span>
                    <Link
                      href={`${catalogHref}/${selectedProduct.id}`}
                      className="font-serif text-lg font-medium text-[#2C2416] hover:text-[#C17B5C] truncate block"
                    >
                      {selectedProduct.name}
                    </Link>
                    <div className="flex items-center gap-3 text-xs mt-1">
                      <span className="font-semibold">
                        {fmtByn(selectedProduct.price)} / шт.
                      </span>
                      <span className="text-[#8C7E72]">
                        {selectedProduct.inStock ? "В наличии" : "Под заказ"}
                      </span>
                    </div>
                  </div>
                </div>
              ) : orderTab === "custom" ? (
                <div className="hidden lg:block p-5 bg-white/80 border border-[#C17B5C]/40 rounded-2xl space-y-2">
                  <div className="flex items-center gap-2 text-xs uppercase tracking-wider text-[#C17B5C] font-mono">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Печать по вашему дизайну</span>
                  </div>
                  <p className="text-sm text-[#6B5D4F] leading-relaxed">
                    Изготовим светильник или декор по вашим размерам и референсам. Можно прикрепить
                    фото интерьера или набросок от руки.
                  </p>
                </div>
              ) : null}
            </div>

            {/* Блок 2: Форма заказа (на мобильных сразу после заголовка, на ПК — справа) */}
            <div className="lg:col-span-7 lg:col-start-6 lg:row-start-1 lg:row-span-2 bg-white/70 border border-[#E8DCC8]/80 rounded-2xl p-4 sm:p-8 lg:p-10 shadow-sm">
              {createdOrder ? (
                <div className="py-8 sm:py-10 text-center space-y-5">
                  <CheckCircle2 className="w-14 h-14 text-emerald-700 mx-auto" />
                  <div className="space-y-2">
                    <span className="text-xs uppercase tracking-[0.2em] text-[#C17B5C] font-mono block">
                      Заказ #{createdOrder.orderId} принят
                    </span>
                    <h2 className="text-2xl sm:text-3xl font-light font-serif">
                      Спасибо за заказ!
                    </h2>
                    <p className="text-sm text-[#6B5D4F] max-w-md mx-auto leading-relaxed">
                      Заявка на <b>{createdOrder.productName}</b>
                      {createdOrder.totalPrice !== null
                        ? ` (${fmtByn(createdOrder.totalPrice)}`
                        : ""}
                      {createdOrder.deliveryCost !== null && createdOrder.deliveryCost > 0
                        ? ` + доставка ${fmtFrom(
                            createdOrder.deliveryCost,
                            createdOrder.deliveryCurrency
                          )}`
                        : createdOrder.deliveryCost === 0
                          ? " · доставка бесплатно"
                          : ""}
                      {createdOrder.totalPrice !== null ? ")" : ""} сохранена. Скоро свяжемся с вами!
                    </p>
                  </div>

                  {createdOrder.trackingCode && (
                    <div className="inline-flex flex-wrap items-center justify-center gap-3 px-4 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#E8DCC8] text-sm">
                      <span className="text-xs text-[#8C7E72] font-mono uppercase">
                        Код отслеживания:
                      </span>
                      <b className="font-mono select-all text-[#2C2416]">
                        {createdOrder.trackingCode}
                      </b>
                      <button
                        type="button"
                        onClick={() => copyTrackingCode(createdOrder.trackingCode)}
                        className="text-xs font-mono text-[#C17B5C] underline py-1"
                      >
                        {copiedCode ? "Скопирован" : "Копировать"}
                      </button>
                    </div>
                  )}

                  <div className="flex flex-col sm:flex-row justify-center gap-3 pt-2">
                    {createdOrder.trackingCode && (
                      <Link
                        href={`${trackHref}?code=${encodeURIComponent(createdOrder.trackingCode)}`}
                        className="min-h-[46px] inline-flex items-center justify-center px-6 py-3 rounded-full bg-[#C17B5C] text-[#FAF7F2] hover:bg-[#2C2416] text-xs uppercase tracking-wider transition-colors"
                      >
                        Отследить заказ
                      </Link>
                    )}
                    <button
                      type="button"
                      onClick={() => setCreatedOrder(null)}
                      className="min-h-[46px] px-6 py-3 rounded-full bg-[#2C2416] text-[#FAF7F2] hover:bg-[#C17B5C] text-xs uppercase tracking-wider transition-colors"
                    >
                      Оформить ещё один
                    </button>
                    <Link
                      href={catalogHref}
                      className="min-h-[46px] inline-flex items-center justify-center px-6 py-3 rounded-full border border-[#E8DCC8] bg-white hover:border-[#2C2416] text-xs uppercase tracking-wider transition-colors"
                    >
                      В каталог
                    </Link>
                  </div>
                </div>
              ) : (
                <>
                  {/* Вкладки типа заказа */}
                  <div
                    role="tablist"
                    aria-label="Тип заказа"
                    className="grid grid-cols-2 gap-2 p-1.5 bg-[#FAF7F2] border border-[#E8DCC8] rounded-xl mb-6"
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={orderTab === "catalog"}
                      onClick={() => {
                        setOrderTab("catalog")
                        setErrorMsg("")
                      }}
                      className={`min-h-[44px] flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg text-xs sm:text-sm font-medium transition-all touch-manipulation ${
                        orderTab === "catalog"
                          ? "bg-[#2C2416] text-[#FAF7F2] shadow-sm"
                          : "text-[#6B5D4F] hover:text-[#2C2416]"
                      }`}
                    >
                      <LayoutGrid className="w-4 h-4" />
                      <span>Из каталога</span>
                    </button>

                    <button
                      type="button"
                      role="tab"
                      aria-selected={orderTab === "custom"}
                      onClick={() => {
                        setOrderTab("custom")
                        setErrorMsg("")
                      }}
                      className={`min-h-[44px] flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg text-xs sm:text-sm font-medium transition-all touch-manipulation ${
                        orderTab === "custom"
                          ? "bg-[#2C2416] text-[#FAF7F2] shadow-sm"
                          : "text-[#6B5D4F] hover:text-[#2C2416]"
                      }`}
                    >
                      <Sparkles className="w-4 h-4" />
                      <span>Свой дизайн</span>
                    </button>
                  </div>

                  <form onSubmit={handleSubmit} className="space-y-5">
                    <input
                      type="text"
                      name="website"
                      tabIndex={-1}
                      autoComplete="off"
                      aria-hidden="true"
                      className="hidden"
                    />

                    {/* ========== ВКЛАДКА 1: ИЗ КАТАЛОГА ========== */}
                    {orderTab === "catalog" && (
                      <>
                        {products.length === 0 ? (
                          <div className="p-4 rounded-xl bg-[#FAF7F2] border border-[#E8DCC8] text-xs text-[#6B5D4F]">
                            В каталоге пока нет товаров. Перейдите на вкладку «Свой дизайн».
                          </div>
                        ) : !isChangingModel && selectedProduct ? (
                          <div className="p-3.5 sm:p-4 rounded-xl bg-[#FAF7F2]/80 border border-[#E8DCC8] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                            <input type="hidden" name="productId" value={selectedProduct.id} />
                            <div className="flex items-center gap-3.5 min-w-0">
                              <img
                                src={selectedProduct.images[0] || "/placeholder.svg"}
                                alt={selectedProduct.name}
                                className="w-16 h-16 rounded-lg object-cover border border-[#E8DCC8] flex-shrink-0"
                              />
                              <div className="min-w-0">
                                <span className="text-[10px] uppercase tracking-wider text-[#8C7E72] font-mono block">
                                  Ваш заказ
                                </span>
                                <p className="font-serif text-lg font-medium text-[#2C2416] truncate">
                                  {selectedProduct.name}
                                </p>
                                <p className="text-xs text-[#6B5D4F]">
                                  {fmtByn(selectedProduct.price)} / шт.
                                </p>
                              </div>
                            </div>

                            <div className="flex items-center justify-between sm:justify-end gap-4 pt-2 sm:pt-0 border-t sm:border-t-0 border-[#E8DCC8]/60">
                              <QuantityStepper value={quantity} onChange={setQuantity} />
                              <button
                                type="button"
                                onClick={() => setIsChangingModel(true)}
                                className="text-xs underline text-[#8C7E72] hover:text-[#C17B5C] py-2"
                              >
                                Сменить модель
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="flex flex-col sm:flex-row gap-4 sm:items-end">
                            <div ref={modelMenuRef} className="flex-1 relative min-w-0">
                              <span className="block text-xs uppercase tracking-[0.15em] text-[#8C7E72] mb-2 font-mono">
                                Модель из каталога *
                              </span>
                              <button
                                type="button"
                                onClick={() => setModelMenuOpen((v) => !v)}
                                aria-expanded={modelMenuOpen}
                                className="w-full min-h-[48px] flex items-center justify-between gap-3 px-3.5 py-2.5 bg-[#FAF7F2]/70 hover:bg-white border border-[#E8DCC8] hover:border-[#2C2416] rounded-xl text-base sm:text-sm text-[#2C2416] transition-colors text-left touch-manipulation"
                              >
                                {selectedProduct ? (
                                  <span className="flex items-center gap-3 min-w-0">
                                    <img
                                      src={selectedProduct.images[0] || "/placeholder.svg"}
                                      alt=""
                                      className="w-8 h-8 rounded-md object-cover flex-shrink-0 border border-[#E8DCC8]"
                                    />
                                    <span className="truncate font-medium">
                                      {selectedProduct.name} — {fmtByn(selectedProduct.price)}
                                    </span>
                                  </span>
                                ) : (
                                  <span className="text-[#8C7E72]">Выберите модель...</span>
                                )}
                                <ChevronDown
                                  className={`w-4 h-4 text-[#8C7E72] flex-shrink-0 transition-transform duration-200 ${
                                    modelMenuOpen ? "rotate-180" : ""
                                  }`}
                                />
                              </button>

                              {modelMenuOpen && (
                                <div className="absolute left-0 right-0 mt-2 z-40 bg-white border border-[#E8DCC8] rounded-xl shadow-xl overflow-hidden max-h-[55vh] overflow-y-auto divide-y divide-[#E8DCC8]/40">
                                  {products.map((p) => {
                                    const active = String(p.id) === selectedProductId
                                    return (
                                      <button
                                        key={p.id}
                                        type="button"
                                        onClick={() => {
                                          setSelectedProductId(String(p.id))
                                          setModelMenuOpen(false)
                                        }}
                                        className={`w-full px-3.5 py-3 text-left flex items-center justify-between gap-3 transition-colors touch-manipulation ${
                                          active ? "bg-[#FAF7F2]" : "hover:bg-[#FAF7F2]/70"
                                        }`}
                                      >
                                        <div className="flex items-center gap-3 min-w-0">
                                          <img
                                            src={p.images[0] || "/placeholder.svg"}
                                            alt=""
                                            loading="lazy"
                                            className="w-11 h-11 rounded-lg object-cover border border-[#E8DCC8] flex-shrink-0"
                                          />
                                          <div className="min-w-0">
                                            <div className="text-sm font-medium text-[#2C2416] truncate">
                                              {p.name}
                                            </div>
                                            <div className="text-xs text-[#8C7E72]">
                                              {fmtByn(p.price)} ·{" "}
                                              {p.inStock ? "В наличии" : "Под заказ"}
                                            </div>
                                          </div>
                                        </div>
                                        {active && (
                                          <Check className="w-4 h-4 text-[#C17B5C] flex-shrink-0" />
                                        )}
                                      </button>
                                    )
                                  })}
                                </div>
                              )}
                            </div>

                            <div>
                              <span className="block text-xs uppercase tracking-[0.15em] text-[#8C7E72] mb-2 font-mono">
                                Кол-во *
                              </span>
                              <QuantityStepper value={quantity} onChange={setQuantity} />
                            </div>
                          </div>
                        )}
                      </>
                    )}

                    {/* ========== ВКЛАДКА 2: СВОЙ ДИЗАЙН ========== */}
                    {orderTab === "custom" && (
                      <>
                        <input type="hidden" name="productId" value="custom" />
                        <div className="flex flex-col sm:flex-row gap-4 sm:items-end">
                          <div className="flex-1">
                            <label
                              htmlFor="customDimensions"
                              className="block text-xs uppercase tracking-[0.15em] text-[#8C7E72] mb-2 font-mono"
                            >
                              Желаемые размеры
                            </label>
                            <input
                              id="customDimensions"
                              name="customDimensions"
                              type="text"
                              maxLength={120}
                              placeholder="Напр., высота 30 см, диаметр 18 см"
                              className="w-full min-h-[48px] px-4 py-3 bg-[#FAF7F2]/50 border border-[#E8DCC8] rounded-xl text-base sm:text-sm text-[#2C2416] placeholder:text-[#8C7E72]/50 focus:outline-none focus:border-[#2C2416]"
                            />
                          </div>

                          <div>
                            <span className="block text-xs uppercase tracking-[0.15em] text-[#8C7E72] mb-2 font-mono">
                              Кол-во *
                            </span>
                            <QuantityStepper value={quantity} onChange={setQuantity} />
                          </div>
                        </div>

                        <div>
                          <label
                            htmlFor="comment"
                            className="block text-xs uppercase tracking-[0.15em] text-[#8C7E72] mb-2 font-mono"
                          >
                            Описание идеи / параметры дизайна *
                          </label>
                          <textarea
                            id="comment"
                            name="comment"
                            required
                            rows={4}
                            maxLength={2000}
                            placeholder="Опишите форму, фактуру, цоколь (E14/E27/LED), температуру света..."
                            className="w-full px-4 py-3 bg-[#FAF7F2]/50 border border-[#E8DCC8] rounded-xl text-base sm:text-sm text-[#2C2416] placeholder:text-[#8C7E72]/50 focus:outline-none focus:border-[#2C2416] resize-none leading-relaxed"
                          />
                        </div>

                        <div>
                          <span className="block text-xs uppercase tracking-[0.15em] text-[#8C7E72] mb-2 font-mono">
                            Эскизы, фото или референсы (до 5 картинок)
                          </span>
                          <input
                            ref={fileInputRef}
                            type="file"
                            id="order-files"
                            multiple
                            accept="image/jpeg,image/png,image/webp,image/avif,image/gif"
                            onChange={handleFileChange}
                            className="hidden"
                          />
                          <label
                            htmlFor="order-files"
                            className="flex items-center justify-center gap-2.5 w-full min-h-[54px] px-4 py-4 border border-dashed border-[#C17B5C]/60 bg-[#FAF7F2]/70 hover:border-[#2C2416] hover:bg-[#FAF7F2] rounded-xl cursor-pointer transition-colors group touch-manipulation"
                          >
                            <Upload className="w-4 h-4 text-[#8C7E72] group-hover:text-[#2C2416] transition-colors" />
                            <span className="text-xs sm:text-sm text-[#6B5D4F] font-sans">
                              {attachedFiles.length > 0
                                ? `Прикреплено изображений: ${attachedFiles.length} / 5`
                                : "Прикрепить фото или эскиз"}
                            </span>
                          </label>

                          {attachedFiles.length > 0 && (
                            <div className="mt-3 space-y-2">
                              {attachedFiles.map((item) => (
                                <div
                                  key={item.id}
                                  className="flex items-center justify-between p-2.5 bg-white border border-[#E8DCC8] rounded-xl text-xs"
                                >
                                  <div className="flex items-center gap-3 min-w-0 pr-3">
                                    {item.previewUrl ? (
                                      <img
                                        src={item.previewUrl}
                                        alt={item.file.name}
                                        className="w-11 h-11 rounded-lg object-cover border border-[#E8DCC8]/60 flex-shrink-0"
                                      />
                                    ) : (
                                      <div className="w-11 h-11 rounded-lg bg-[#FAF7F2] flex items-center justify-center flex-shrink-0 border border-[#E8DCC8]/60">
                                        <Paperclip className="w-4 h-4 text-[#8C7E72]" />
                                      </div>
                                    )}
                                    <div className="truncate">
                                      <p className="font-medium text-[#2C2416] truncate">
                                        {item.file.name}
                                      </p>
                                      <p className="text-[11px] text-[#8C7E72] font-mono">
                                        {Math.round(item.file.size / 1024)} KB
                                      </p>
                                    </div>
                                  </div>

                                  <button
                                    type="button"
                                    onClick={() => removeFile(item.id)}
                                    aria-label="Удалить файл"
                                    className="p-2 rounded-lg hover:bg-neutral-100 text-[#8C7E72] hover:text-[#2C2416] transition-colors flex-shrink-0"
                                  >
                                    <X className="w-4 h-4" />
                                  </button>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </>
                    )}

                    {/* Контакты */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label
                          htmlFor="customerName"
                          className="block text-xs uppercase tracking-[0.15em] text-[#8C7E72] mb-2 font-mono"
                        >
                          Ваше имя *
                        </label>
                        <input
                          id="customerName"
                          name="customerName"
                          type="text"
                          autoComplete="name"
                          required
                          minLength={2}
                          maxLength={100}
                          placeholder="Алексей"
                          className="w-full min-h-[48px] px-4 py-3 bg-[#FAF7F2]/50 border border-[#E8DCC8] rounded-xl text-base sm:text-sm text-[#2C2416] placeholder:text-[#8C7E72]/50 focus:outline-none focus:border-[#2C2416]"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="customerPhone"
                          className="block text-xs uppercase tracking-[0.15em] text-[#8C7E72] mb-2 font-mono"
                        >
                          Телефон *
                        </label>
                        <input
                          id="customerPhone"
                          name="customerPhone"
                          type="tel"
                          inputMode="tel"
                          autoComplete="tel"
                          required
                          placeholder="+375 (29) 000-00-00"
                          className="w-full min-h-[48px] px-4 py-3 bg-[#FAF7F2]/50 border border-[#E8DCC8] rounded-xl text-base sm:text-sm text-[#2C2416] placeholder:text-[#8C7E72]/50 focus:outline-none focus:border-[#2C2416]"
                        />
                      </div>

                      <div className={orderTab === "catalog" ? "sm:col-span-2" : ""}>
                        <label
                          htmlFor="customerEmail"
                          className="block text-xs uppercase tracking-[0.15em] text-[#8C7E72] mb-2 font-mono"
                        >
                          Email <span className="text-[#C17B5C]">(для отправки чека)</span>
                        </label>
                        <input
                          id="customerEmail"
                          name="customerEmail"
                          type="email"
                          autoComplete="email"
                          maxLength={120}
                          placeholder="alex@example.com"
                          className="w-full min-h-[48px] px-4 py-3 bg-[#FAF7F2]/50 border border-[#E8DCC8] rounded-xl text-base sm:text-sm text-[#2C2416] placeholder:text-[#8C7E72]/50 focus:outline-none focus:border-[#2C2416]"
                        />
                        <p className="mt-1.5 text-[11px] text-[#8C7E72] leading-snug">
                          На этот адрес мы отправим электронный чек заказа и код отслеживания.
                        </p>
                      </div>

                      {orderTab === "custom" && (
                        <div>
                          <label
                            htmlFor="customerTelegram"
                            className="block text-xs uppercase tracking-[0.15em] text-[#8C7E72] mb-2 font-mono"
                          >
                            Telegram (для согласования макета)
                          </label>
                          <input
                            id="customerTelegram"
                            name="customerTelegram"
                            type="text"
                            maxLength={80}
                            placeholder="@username"
                            className="w-full min-h-[48px] px-4 py-3 bg-[#FAF7F2]/50 border border-[#E8DCC8] rounded-xl text-base sm:text-sm text-[#2C2416] placeholder:text-[#8C7E72]/50 focus:outline-none focus:border-[#2C2416]"
                          />
                        </div>
                      )}
                    </div>

                    {/* Доставка */}
                    <div className="space-y-4">
                      <div ref={deliveryRef} className="relative">
                        <span className="block text-xs uppercase tracking-[0.15em] text-[#8C7E72] mb-2 font-mono">
                          Способ получения / доставки *
                        </span>

                        <button
                          type="button"
                          onClick={() => {
                            setHoveredDelivery(deliveryMethod)
                            setDeliveryOpen((v) => !v)
                          }}
                          aria-expanded={deliveryOpen}
                          className="w-full min-h-[50px] flex items-center justify-between gap-2.5 px-3.5 sm:px-4 py-3 bg-[#FAF7F2]/70 hover:bg-white border border-[#E8DCC8] hover:border-[#2C2416] rounded-xl text-sm text-[#2C2416] transition-colors text-left touch-manipulation"
                        >
                          <span className="flex items-center gap-2.5 min-w-0">
                            <Truck className="w-4 h-4 text-[#C17B5C] flex-shrink-0" />
                            <span className="font-medium truncate">
                              {selectedDeliveryInfo.title}
                            </span>
                          </span>
                          <span className="flex items-center gap-1.5 flex-shrink-0">
                            <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-[#F4EFEA] text-[#6B5D4F]">
                              {selectedDeliveryInfo.shortBadge}
                            </span>
                            <ChevronDown
                              className={`w-4 h-4 text-[#8C7E72] transition-transform duration-200 ${
                                deliveryOpen ? "rotate-180" : ""
                              }`}
                            />
                          </span>
                        </button>

                        {deliveryOpen && (
                          <div className="mt-2 md:absolute md:left-0 md:right-0 z-40 bg-white border border-[#E8DCC8] rounded-2xl shadow-xl overflow-hidden">
                            <div className="grid grid-cols-1 md:grid-cols-12">
                              <div className="md:col-span-6 divide-y divide-[#E8DCC8]/40">
                                {deliveryOptions.map((opt) => {
                                  const active = opt.value === deliveryMethod
                                  const hovered = opt.value === hoveredDelivery
                                  return (
                                    <button
                                      key={opt.value}
                                      type="button"
                                      onMouseEnter={() => setHoveredDelivery(opt.value)}
                                      onFocus={() => setHoveredDelivery(opt.value)}
                                      onClick={() => {
                                        setDeliveryMethod(opt.value)
                                        setDeliveryOpen(false)
                                      }}
                                      className={`w-full min-h-[52px] px-4 py-3 text-left flex items-center justify-between gap-2 transition-colors touch-manipulation ${
                                        hovered
                                          ? "bg-[#FAF7F2]"
                                          : active
                                            ? "bg-[#FAF7F2]/60"
                                            : "bg-white hover:bg-[#FAF7F2]"
                                      }`}
                                    >
                                      <div className="min-w-0">
                                        <div className="text-sm font-medium text-[#2C2416]">
                                          {opt.title}
                                        </div>
                                        <div className="text-[11px] font-mono text-[#C17B5C] mt-0.5">
                                          {opt.shortBadge}
                                        </div>
                                      </div>
                                      {active && (
                                        <Check className="w-4 h-4 text-[#C17B5C] flex-shrink-0" />
                                      )}
                                    </button>
                                  )
                                })}
                              </div>

                              <div className="hidden md:flex md:col-span-6 bg-[#FAF7F2] border-l border-[#E8DCC8] p-4 flex-col justify-between">
                                <div className="space-y-2.5">
                                  <div className="flex items-center gap-1.5 text-[11px] uppercase tracking-wider text-[#C17B5C] font-mono">
                                    <Info className="w-3.5 h-3.5" />
                                    <span>Условия доставки</span>
                                  </div>
                                  <div className="font-serif text-base font-medium text-[#2C2416]">
                                    {hoveredDeliveryInfo.title}
                                  </div>
                                  <ul className="space-y-1.5 text-xs text-[#6B5D4F] leading-relaxed">
                                    {hoveredDeliveryInfo.details.map((d) => (
                                      <li key={d.label}>
                                        <b className="text-[#2C2416]">{d.label}:</b> {d.text}
                                      </li>
                                    ))}
                                  </ul>
                                </div>
                              </div>
                            </div>
                          </div>
                        )}

                        <div className="mt-2.5 p-3.5 rounded-xl bg-[#FAF7F2] border border-[#E8DCC8]/80 space-y-1.5 text-xs text-[#6B5D4F]">
                          {selectedDeliveryInfo.details.map((d) => (
                            <div key={d.label} className="flex items-start gap-2">
                              <span className="text-[#C17B5C] font-bold">•</span>
                              <span>
                                <b className="text-[#2C2416]">{d.label}:</b> {d.text}
                              </span>
                            </div>
                          ))}
                          {deliveryMethod === "post_belarus" &&
                            itemsTotal !== null &&
                            itemsTotal < 200 && (
                              <div className="pt-1 text-[11px] font-mono text-[#C17B5C]">
                                До бесплатной доставки по Беларуси не хватает{" "}
                                {fmtByn(200 - itemsTotal)}.
                              </div>
                            )}
                          {isFreeBelarusPost && (
                            <div className="pt-1 text-[11px] font-mono text-emerald-700 font-semibold">
                              ✓ Заказ от {fmtByn(200)} — доставка по Беларуси бесплатно!
                            </div>
                          )}
                        </div>
                      </div>

                      {deliveryMethod === "courier_minsk" && (
                        <div>
                          <label
                            htmlFor="deliveryAddress"
                            className="block text-xs uppercase tracking-[0.15em] text-[#8C7E72] mb-2 font-mono"
                          >
                            Адрес доставки по Минску *
                          </label>
                          <input
                            id="deliveryAddress"
                            name="deliveryAddress"
                            type="text"
                            autoComplete="street-address"
                            required
                            minLength={5}
                            maxLength={400}
                            placeholder="Улица, дом, подъезд, квартира"
                            className="w-full min-h-[48px] px-4 py-3 bg-[#FAF7F2]/50 border border-[#E8DCC8] rounded-xl text-base sm:text-sm text-[#2C2416] placeholder:text-[#8C7E72]/50 focus:outline-none focus:border-[#2C2416]"
                          />
                        </div>
                      )}

                      {deliveryMethod === "post_belarus" && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <CustomDropdown
                            label="Вариант доставки по РБ *"
                            value={postSubtype}
                            onChange={(v) => setPostSubtype(v as "pvz" | "door")}
                            options={[
                              {
                                value: "pvz",
                                label: "До отделения (ПВЗ)",
                                hint: "Европочта или Белпочта",
                              },
                              {
                                value: "door",
                                label: "До двери курьером почты",
                                hint: "По адресу получателя",
                              },
                            ]}
                          />

                          <div>
                            <label
                              htmlFor="deliveryAddress"
                              className="block text-xs uppercase tracking-[0.15em] text-[#8C7E72] mb-2 font-mono"
                            >
                              {postSubtype === "pvz"
                                ? "Город, служба и отделение *"
                                : "Город и адрес доставки *"}
                            </label>
                            <input
                              id="deliveryAddress"
                              name="deliveryAddress"
                              type="text"
                              required
                              minLength={5}
                              maxLength={400}
                              placeholder={
                                postSubtype === "pvz"
                                  ? "Брест, Европочта отд. №12"
                                  : "Гродно, ул. Советская 10, кв. 5"
                              }
                              className="w-full min-h-[48px] px-4 py-3 bg-[#FAF7F2]/50 border border-[#E8DCC8] rounded-xl text-base sm:text-sm text-[#2C2416] placeholder:text-[#8C7E72]/50 focus:outline-none focus:border-[#2C2416]"
                            />
                          </div>
                        </div>
                      )}

                      {deliveryMethod === "cdek_russia" && (
                        <div className="p-3.5 sm:p-4 rounded-2xl bg-[#FAF7F2] border border-[#C17B5C]/40 space-y-4">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] sm:text-xs uppercase tracking-wider font-mono text-[#C17B5C] font-semibold">
                              Калькулятор СДЭК (Минск → Россия)
                            </span>
                            {cdekLoading && (
                              <span className="text-[11px] font-mono text-[#8C7E72]">
                                Расчёт...
                              </span>
                            )}
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <CustomDropdown
                              label="Способ получения СДЭК *"
                              value={cdekSubtype}
                              onChange={(v) => setCdekSubtype(v as "pvz" | "door")}
                              options={[
                                {
                                  value: "pvz",
                                  label: "До склада СДЭК (ПВЗ)",
                                  hint: "Забрать в пункте выдачи",
                                },
                                {
                                  value: "door",
                                  label: "Курьером СДЭК до двери",
                                  hint: "Доставка по адресу",
                                },
                              ]}
                            />

                            <div className="relative">
                              <label
                                htmlFor="cdek-city"
                                className="block text-xs uppercase tracking-[0.15em] text-[#8C7E72] mb-2 font-mono"
                              >
                                Город в России *
                              </label>
                              <input
                                id="cdek-city"
                                type="text"
                                value={cdekCityInput}
                                onFocus={() => setCdekCitySuggestionsOpen(true)}
                                onChange={(e) => {
                                  setCdekCityInput(e.target.value)
                                  setCdekCitySuggestionsOpen(true)
                                }}
                                onBlur={() => {
                                  setTimeout(() => setCdekCitySuggestionsOpen(false), 180)
                                  if (
                                    cdekCityInput.trim().length >= 2 &&
                                    cdekCityInput.trim() !== selectedCdekCity.city
                                  ) {
                                    setSelectedCdekCity({
                                      code: 0,
                                      city: cdekCityInput.trim(),
                                      region: "",
                                    })
                                  }
                                }}
                                placeholder="Напр., Москва"
                                className="w-full min-h-[48px] px-4 py-3 bg-white border border-[#E8DCC8] rounded-xl text-base sm:text-sm text-[#2C2416] focus:outline-none focus:border-[#2C2416]"
                              />

                              {cdekCitySuggestionsOpen && cdekCities.length > 0 && (
                                <div className="absolute left-0 right-0 mt-1.5 z-40 bg-white border border-[#E8DCC8] rounded-xl shadow-lg max-h-52 overflow-y-auto divide-y divide-[#E8DCC8]/40">
                                  {cdekCities.map((c) => (
                                    <button
                                      key={`${c.code}-${c.city}`}
                                      type="button"
                                      onMouseDown={(e) => {
                                        e.preventDefault()
                                        setCdekCityInput(c.city)
                                        setSelectedCdekCity(c)
                                        setCdekCitySuggestionsOpen(false)
                                      }}
                                      className="w-full min-h-[44px] px-3.5 py-2.5 text-left text-xs hover:bg-[#FAF7F2] flex items-center justify-between gap-2"
                                    >
                                      <span className="font-medium text-[#2C2416]">{c.city}</span>
                                      <span className="text-[#8C7E72] truncate">{c.region}</span>
                                    </button>
                                  ))}
                                </div>
                              )}
                            </div>
                          </div>

                          <div className="flex flex-wrap gap-1.5">
                            {POPULAR_RU_CITIES.map((city) => (
                              <button
                                key={city}
                                type="button"
                                onClick={() => {
                                  setCdekCityInput(city)
                                  setSelectedCdekCity({ code: 0, city, region: "" })
                                }}
                                className={`min-h-[32px] px-3 py-1 rounded-full text-xs border transition-colors touch-manipulation ${
                                  selectedCdekCity.city === city
                                    ? "bg-[#2C2416] text-[#FAF7F2] border-[#2C2416]"
                                    : "bg-white border-[#E8DCC8] text-[#6B5D4F] hover:border-[#C17B5C]"
                                }`}
                              >
                                {city}
                              </button>
                            ))}
                          </div>

                          {cdekCalc && cdekCalc.tariffs.length > 0 && (
                            <CustomDropdown
                              label={
                                cdekCalc.isEstimate
                                  ? "Ориентировочный тариф СДЭК"
                                  : "Тариф СДЭК *"
                              }
                              value={selectedTariffCode}
                              onChange={setSelectedTariffCode}
                              options={cdekCalc.tariffs.map((t) => ({
                                value: String(t.tariffCode),
                                label: `${t.tariffName} — ${fmtFrom(t.deliverySum, t.currency)}`,
                                hint: `Срок: ${t.periodMin}–${t.periodMax} раб. дн.`,
                              }))}
                            />
                          )}

                          {cdekSubtype === "pvz" ? (
                            cdekCalc && cdekCalc.pvzList.length > 0 ? (
                              <CustomDropdown
                                label="Пункт выдачи (склад СДЭК) *"
                                value={selectedPvzAddress}
                                onChange={setSelectedPvzAddress}
                                options={cdekCalc.pvzList.map((p) => ({
                                  value: `${p.name} — ${p.address}`,
                                  label: `${p.name} · ${p.address}`,
                                  hint: p.workTime,
                                }))}
                              />
                            ) : (
                              <div>
                                <label
                                  htmlFor="deliveryAddress"
                                  className="block text-xs uppercase tracking-[0.15em] text-[#8C7E72] mb-2 font-mono"
                                >
                                  Адрес удобного ПВЗ СДЭК *
                                </label>
                                <input
                                  id="deliveryAddress"
                                  name="deliveryAddress"
                                  type="text"
                                  required
                                  minLength={4}
                                  maxLength={400}
                                  placeholder="Напр., ПВЗ на ул. Тверская, 12"
                                  className="w-full min-h-[48px] px-4 py-3 bg-white border border-[#E8DCC8] rounded-xl text-base sm:text-sm text-[#2C2416]"
                                />
                              </div>
                            )
                          ) : (
                            <div>
                              <label
                                htmlFor="deliveryAddress"
                                className="block text-xs uppercase tracking-[0.15em] text-[#8C7E72] mb-2 font-mono"
                              >
                                Адрес доставки в г. {selectedCdekCity.city} *
                              </label>
                              <input
                                id="deliveryAddress"
                                name="deliveryAddress"
                                type="text"
                                required
                                minLength={5}
                                maxLength={400}
                                placeholder="Улица, дом, квартира"
                                className="w-full min-h-[48px] px-4 py-3 bg-white border border-[#E8DCC8] rounded-xl text-base sm:text-sm text-[#2C2416]"
                              />
                            </div>
                          )}

                          {activeCdekTariff && (
                            <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-white border border-[#E8DCC8] text-xs">
                              <span className="inline-flex items-center gap-1.5 text-[#6B5D4F]">
                                <Clock className="w-3.5 h-3.5 text-[#C17B5C]" />
                                Срок: {activeCdekTariff.periodMin}–{activeCdekTariff.periodMax} раб. дн.
                              </span>
                              <span className="inline-flex items-center gap-1.5 font-semibold text-[#2C2416]">
                                <MapPin className="w-3.5 h-3.5 text-[#C17B5C]" />
                                Доставка СДЭК: {cdekCalc?.isEstimate ? "~" : ""}
                                {fmtFrom(activeCdekTariff.deliverySum, activeCdekTariff.currency)}
                              </span>
                            </div>
                          )}

                          {cdekCalc?.note && (
                            <p className="text-[11px] text-[#8C7E72] leading-relaxed">
                              {cdekCalc.note}
                            </p>
                          )}
                          {cdekCalc?.error && (
                            <p className="text-xs text-rose-600">{cdekCalc.error}</p>
                          )}
                        </div>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="colorPreference"
                        className="block text-xs uppercase tracking-[0.15em] text-[#8C7E72] mb-2 font-mono"
                      >
                        Цвет / оттенок пластика
                      </label>
                      <input
                        id="colorPreference"
                        name="colorPreference"
                        type="text"
                        maxLength={120}
                        placeholder="Напр., тёплый белый, слоновая кость, терракота..."
                        className="w-full min-h-[48px] px-4 py-3 bg-[#FAF7F2]/50 border border-[#E8DCC8] rounded-xl text-base sm:text-sm text-[#2C2416] placeholder:text-[#8C7E72]/50 focus:outline-none focus:border-[#2C2416]"
                      />
                    </div>

                    {orderTab === "catalog" && (
                      <div>
                        <label
                          htmlFor="comment"
                          className="block text-xs uppercase tracking-[0.15em] text-[#8C7E72] mb-2 font-mono"
                        >
                          Пожелания к заказу (опционально)
                        </label>
                        <textarea
                          id="comment"
                          name="comment"
                          rows={2}
                          maxLength={2000}
                          placeholder="Удобное время доставки, температура света..."
                          className="w-full px-4 py-3 bg-[#FAF7F2]/50 border border-[#E8DCC8] rounded-xl text-base sm:text-sm text-[#2C2416] placeholder:text-[#8C7E72]/50 focus:outline-none focus:border-[#2C2416] resize-none leading-relaxed"
                        />
                      </div>
                    )}

                    <div className="pt-3 border-t border-[#E8DCC8]/70 space-y-4">
                      <div className="space-y-1.5 text-xs text-[#6B5D4F]">
                        {orderTab === "catalog" && itemsTotal !== null && (
                          <div className="flex justify-between">
                            <span>Товары ({quantity} шт.)</span>
                            <span>{fmtByn(itemsTotal)}</span>
                          </div>
                        )}
                        <div className="flex justify-between">
                          <span>Доставка ({selectedDeliveryInfo.title})</span>
                          <span>
                            {deliveryMethod === "pickup" || isFreeBelarusPost
                              ? "Бесплатно"
                              : deliveryMethod === "courier_minsk"
                                ? fmtByn(10)
                                : deliveryMethod === "cdek_russia" && activeCdekTariff
                                  ? `${cdekCalc?.isEstimate ? "~" : ""}${fmtFrom(
                                      activeCdekTariff.deliverySum,
                                      activeCdekTariff.currency
                                    )}`
                                  : "По тарифам почты"}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-baseline justify-between gap-4">
                        <div>
                          <span className="text-xs uppercase tracking-wider text-[#8C7E72] font-mono block">
                            Итого
                          </span>
                          {activeCurrency !== "BYN" && activeRates.date && (
                            <span className="text-[11px] font-mono text-[#8C7E72]">
                              Курс от {activeRates.date}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center justify-end gap-2">
                          <span className="text-xl sm:text-2xl font-serif font-medium text-[#2C2416] text-right">
                            {renderSummaryLine()}
                          </span>
                          <CurrencySwitcher
                            initialCurrency={activeCurrency}
                            initialRates={activeRates}
                          />
                        </div>
                      </div>

                      {activeCurrency !== "BYN" && itemsTotal !== null && orderTab === "catalog" && (
                        <p className="text-[11px] text-[#8C7E72] leading-relaxed">
                          Все валюты, кроме белорусских рублей (BYN), указаны исключительно для справки. Оплата осуществляется в BYN ({formatMoney(itemsTotal, "BYN")}).
                        </p>
                      )}

                      <label className="flex items-start gap-3 p-3.5 rounded-xl bg-[#FAF7F2] border border-[#E8DCC8] cursor-pointer text-xs text-[#6B5D4F] leading-relaxed">
                        <input
                          type="checkbox"
                          name="privacyConsent"
                          required
                          className="mt-0.5 w-4 h-4 accent-[#2C2416] flex-shrink-0"
                        />
                        <span>
                          Я ознакомлен(а) с{" "}
                          <Link href={offerHref} target="_blank" className="underline text-[#2C2416] hover:text-[#C17B5C]">
                            условиями заказа
                          </Link>{" "}
                          и{" "}
                          <Link href={privacyHref} target="_blank" className="underline text-[#2C2416] hover:text-[#C17B5C]">
                            Политикой обработки ПД
                          </Link>
                          , даю согласие на обработку моих персональных данных (в т.ч. трансграничную передачу согласно разделу 6 Политики) *
                        </span>
                      </label>

                      {errorMsg && (
                        <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs text-center">
                          {errorMsg}
                        </div>
                      )}

                      <button
                        type="submit"
                        disabled={
                          isSubmitting || (orderTab === "catalog" && products.length === 0)
                        }
                        className="w-full inline-flex items-center justify-center gap-3 min-h-[52px] px-8 py-3.5 bg-[#2C2416] text-[#FAF7F2] hover:bg-[#C17B5C] active:scale-[0.99] disabled:opacity-50 disabled:cursor-not-allowed transition-all rounded-full text-xs uppercase tracking-wider font-medium font-sans shadow-sm touch-manipulation"
                      >
                        {isSubmitting ? (
                          <>
                            <div className="w-4 h-4 border-2 border-white/20 border-t-white rounded-full animate-spin" />
                            <span>Сохранение заказа...</span>
                          </>
                        ) : (
                          <>
                            <span>
                              {orderTab === "custom"
                                ? "Отправить заявку на свой дизайн"
                                : "Оформить заказ"}
                            </span>
                            <ArrowRight className="w-4 h-4" />
                          </>
                        )}
                      </button>
                    </div>
                  </form>
                </>
              )}
            </div>

            {/* Блок 3: Быстрая связь (на мобильных — под формой, на ПК — слева под интро) */}
            <div className="lg:col-span-5 lg:col-start-1 space-y-3 pt-2 lg:pt-4 border-t border-[#E8DCC8]/70">
              <span className="text-xs uppercase tracking-[0.15em] text-[#8C7E72] block mb-2 font-mono">
                Быстрая связь
              </span>

              <Link
                href={LEGAL_INFO.telegramPersonalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full min-h-[52px] flex items-center justify-between p-4 bg-white/70 hover:bg-white border border-[#E8DCC8] rounded-xl transition-all group"
              >
                <div className="flex items-center gap-3">
                  <TelegramIcon className="w-4 h-4 text-[#C17B5C]" />
                  <span className="text-sm font-medium text-[#2C2416]">Telegram</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono text-[#8C7E72] group-hover:text-[#C17B5C] transition-colors">
                    {LEGAL_INFO.telegramPersonalLabel}
                  </span>
                  <ArrowRight className="w-4 h-4 text-[#8C7E72] group-hover:translate-x-0.5 group-hover:text-[#C17B5C] transition-all" />
                </div>
              </Link>

              <button
                type="button"
                onClick={copyPhone}
                className="w-full min-h-[52px] flex items-center justify-between p-4 bg-white/70 hover:bg-white border border-[#E8DCC8] rounded-xl transition-all group text-left touch-manipulation"
              >
                <div className="flex items-center gap-3">
                  <Phone className="w-4 h-4 text-[#C17B5C]" />
                  <span className="text-sm font-medium text-[#2C2416]">+375 (25) 925-62-39</span>
                </div>
                <span className="text-xs font-mono text-[#8C7E72] group-hover:text-[#C17B5C] transition-colors">
                  {copied ? "Скопировано" : "Скопировать"}
                </span>
              </button>

              <Link
                href={LEGAL_INFO.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full min-h-[52px] flex items-center justify-between p-4 bg-white/70 hover:bg-white border border-[#E8DCC8] rounded-xl transition-all group"
              >
                <div className="flex items-center gap-3">
                  <Instagram className="w-4 h-4 text-[#C17B5C]" />
                  <span className="text-sm font-medium text-[#2C2416]">Instagram</span>
                </div>
                <ArrowRight className="w-4 h-4 text-[#8C7E72] group-hover:translate-x-0.5 group-hover:text-[#C17B5C] transition-all" />
              </Link>

              <p className="text-xs text-[#8C7E72] font-mono leading-relaxed pt-2">
                {LEGAL_INFO.orderSchedule}
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
