import Link from "next/link"
import { ArrowRight, MessageSquare, PlusCircle, ShoppingBag, Star } from "lucide-react"
import { getAdminOrders } from "@/actions/orders"
import { getAdminReviews, getCatalogStats } from "@/actions/products"

export const dynamic = "force-dynamic"

export default async function AdminDashboardPage({
  params,
}: {
  params: { locale?: string }
}) {
  const safeLocale = params.locale?.replace(/[^a-zA-Z-]/g, "") || ""
  const adminBase = safeLocale ? `/${safeLocale}/admin` : "/admin"

  const [stats, ordersRes, reviewsRes] = await Promise.all([
    getCatalogStats(),
    getAdminOrders("all"),
    getAdminReviews("pending"),
  ])

  const recentOrders = ordersRes.orders.slice(0, 5)
  const pendingReviews = reviewsRes.reviews.slice(0, 4)

  return (
    <div className="space-y-8">
      {/* Приветствие и быстрые действия */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E8DCC8] pb-5">
        <div>
          <span className="text-xs uppercase tracking-wider text-[#8C7E72] font-mono block">
            Сводка и аналитика
          </span>
          <h1 className="text-2xl sm:text-4xl font-light font-serif">Обзор мастерской</h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href={`${adminBase}/products/editor`}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#2C2416] hover:bg-[#C17B5C] text-[#FAF7F2] text-xs font-medium transition-colors"
          >
            <PlusCircle className="w-3.5 h-3.5" />
            <span>Добавить товар</span>
          </Link>
          <Link
            href={`${adminBase}/orders`}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-[#E8DCC8] bg-white hover:border-[#2C2416] text-xs font-medium transition-colors"
          >
            <ShoppingBag className="w-3.5 h-3.5 text-[#C17B5C]" />
            <span>Заказы</span>
          </Link>
        </div>
      </div>

      {/* KPI карточки */}
      <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <Link
          href={`${adminBase}/products`}
          className="bg-white/80 border border-[#E8DCC8] rounded-xl p-4 hover:border-[#C17B5C] transition-colors"
        >
          <span className="text-[10px] uppercase tracking-wider text-[#8C7E72] font-mono block">
            Всего товаров
          </span>
          <span className="text-2xl font-serif mt-1 block">{stats.total}</span>
        </Link>

        <Link
          href={`${adminBase}/products?stock=in`}
          className="bg-white/80 border border-[#E8DCC8] rounded-xl p-4 hover:border-[#C17B5C] transition-colors"
        >
          <span className="text-[10px] uppercase tracking-wider text-[#8C7E72] font-mono block">
            В наличии
          </span>
          <span className="text-2xl font-serif text-emerald-700 mt-1 block">
            {stats.inStock}
          </span>
        </Link>

        <Link
          href={`${adminBase}/products?stock=out`}
          className="bg-white/80 border border-[#E8DCC8] rounded-xl p-4 hover:border-[#C17B5C] transition-colors"
        >
          <span className="text-[10px] uppercase tracking-wider text-[#8C7E72] font-mono block">
            Под заказ
          </span>
          <span className="text-2xl font-serif text-[#8C7E72] mt-1 block">
            {stats.outOfStock}
          </span>
        </Link>

        <div className="bg-white/80 border border-[#E8DCC8] rounded-xl p-4">
          <span className="text-[10px] uppercase tracking-wider text-[#8C7E72] font-mono block">
            Средняя цена
          </span>
          <span className="text-2xl font-serif mt-1 block">{stats.avgPrice} Br</span>
        </div>

        <Link
          href={`${adminBase}/orders?orderTab=new`}
          className={`border rounded-xl p-4 transition-colors ${
            ordersRes.counts.new > 0
              ? "bg-[#C17B5C]/15 border-[#C17B5C]/50"
              : "bg-white/80 border-[#E8DCC8]"
          }`}
        >
          <span className="text-[10px] uppercase tracking-wider text-[#8C7E72] font-mono block">
            Новые заказы
          </span>
          <span className="text-2xl font-serif text-[#C17B5C] mt-1 block">
            {ordersRes.counts.new}
          </span>
        </Link>

        <Link
          href={`${adminBase}/reviews?reviewTab=pending`}
          className={`border rounded-xl p-4 transition-colors ${
            reviewsRes.counts.pending > 0
              ? "bg-[#C17B5C]/15 border-[#C17B5C]/50"
              : "bg-white/80 border-[#E8DCC8]"
          }`}
        >
          <span className="text-[10px] uppercase tracking-wider text-[#8C7E72] font-mono block">
            Отзывы (ждут)
          </span>
          <span className="text-2xl font-serif text-[#C17B5C] mt-1 block">
            {reviewsRes.counts.pending}
          </span>
        </Link>
      </section>

      {/* Две колонки: Последние заказы и Отзывы на модерацию */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Последние заказы */}
        <section className="lg:col-span-7 bg-white/80 border border-[#E8DCC8] rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-[#E8DCC8]/70 pb-3">
            <div className="flex items-center gap-2">
              <ShoppingBag className="w-4 h-4 text-[#C17B5C]" />
              <h2 className="font-serif text-lg font-medium">Последние заказы</h2>
            </div>
            <Link
              href={`${adminBase}/orders`}
              className="text-xs font-mono text-[#6B5D4F] hover:text-[#C17B5C] flex items-center gap-1"
            >
              <span>Все заказы ({ordersRes.counts.all})</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {recentOrders.length === 0 ? (
            <p className="text-xs text-[#8C7E72] py-6 text-center">Заказов пока нет</p>
          ) : (
            <div className="divide-y divide-[#E8DCC8]/60">
              {recentOrders.map((ord) => (
                <div key={ord.id} className="py-3 flex items-center justify-between gap-3 text-xs">
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[#8C7E72]">#{ord.id}</span>
                      <span className="font-medium truncate">{ord.productName}</span>
                      <span className="text-[#8C7E72]">× {ord.quantity}</span>
                    </div>
                    <p className="text-[#6B5D4F] truncate">
                      {ord.customerName} · {ord.customerPhone}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="font-semibold text-[#2C2416] block">
                      {ord.totalPrice !== null ? `${ord.totalPrice} Br` : "По согласованию"}
                    </span>
                    <span className="text-[10px] font-mono text-[#8C7E72]">
                      {new Date(ord.createdAt).toLocaleDateString("ru-RU")}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Отзывы, требующие внимания */}
        <section className="lg:col-span-5 bg-white/80 border border-[#E8DCC8] rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-[#E8DCC8]/70 pb-3">
            <div className="flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-[#C17B5C]" />
              <h2 className="font-serif text-lg font-medium">Модерация отзывов</h2>
            </div>
            <Link
              href={`${adminBase}/reviews`}
              className="text-xs font-mono text-[#6B5D4F] hover:text-[#C17B5C] flex items-center gap-1"
            >
              <span>Все ({reviewsRes.counts.pending})</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {pendingReviews.length === 0 ? (
            <p className="text-xs text-emerald-800 py-6 text-center font-medium">
              ✓ Все отзывы проверены
            </p>
          ) : (
            <div className="divide-y divide-[#E8DCC8]/60">
              {pendingReviews.map((rev) => (
                <div key={rev.id} className="py-3 space-y-1.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[#2C2416]">{rev.authorName}</span>
                    <span className="inline-flex items-center gap-0.5 text-[#C17B5C]">
                      {Array.from({ length: rev.rating }).map((_, i) => (
                        <Star key={i} className="w-3 h-3 fill-current" />
                      ))}
                    </span>
                  </div>
                  <p className="text-[#6B5D4F] line-clamp-2 italic">
                    {rev.comment || "Без текста"}
                  </p>
                  <p className="text-[10px] font-mono text-[#8C7E72]">
                    Товар: {rev.productName ?? `#${rev.productId}`}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  )
}
