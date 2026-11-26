import { getCurrencyPreference, getExchangeRates } from "@/actions/currency"
import { getAllProducts } from "@/actions/products"
import OrderForm from "@/components/order-form"

export const dynamic = "force-dynamic"

export default async function ContactPage({
  params = {},
  searchParams = {},
}: {
  params?: { locale?: string }
  searchParams?: { productId?: string; tab?: string }
}) {
  const { locale } = params
  const sp = searchParams
  const safeLocale = locale?.replace(/[^a-zA-Z-]/g, "") || ""

  const [products, currency, ratesData] = await Promise.all([
    getAllProducts(),
    getCurrencyPreference(),
    getExchangeRates(),
  ])

  const parsedProductId = sp.productId ? Number(sp.productId) : undefined
  const initialProductId =
    parsedProductId && Number.isSafeInteger(parsedProductId) && parsedProductId > 0
      ? parsedProductId
      : undefined

  return (
    <OrderForm
      key={initialProductId ?? "default"}
      products={products}
      initialProductId={initialProductId}
      initialTab={sp.tab === "custom" ? "custom" : "catalog"}
      initialCurrency={currency}
      initialRates={ratesData}
      homeHref={safeLocale ? `/${safeLocale}` : "/"}
      catalogHref={safeLocale ? `/${safeLocale}/catalog` : "/catalog"}
    />
  )
}
