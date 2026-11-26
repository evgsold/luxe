import Link from "next/link"
import { redirect } from "next/navigation"
import { ArrowLeft, PlusCircle } from "lucide-react"
import { adminCreateOrder } from "@/actions/orders"
import { getAllProducts } from "@/actions/products"
import { SubmitButton } from "@/components/admin-controls"

export const dynamic = "force-dynamic"

export default async function AdminNewOrderPage({
  params,
  searchParams,
}: {
  params: { locale?: string }
  searchParams: { error?: string }
}) {
  const safeLocale = params.locale?.replace(/[^a-zA-Z-]/g, "") || ""
  const adminBase = safeLocale ? `/${safeLocale}/admin` : "/admin"
  const sp = searchParams

  const products = await getAllProducts()

  async function handleAdminCreateAction(formData: FormData) {
    "use server"
    const res = await adminCreateOrder(formData)
    if (!res.ok) {
      redirect(`${adminBase}/orders/new?error=${encodeURIComponent(res.error ?? "Ошибка создания заказа")}`)
    }
    redirect(`${adminBase}/orders?orderTab=all&status=${encodeURIComponent(`Заказ #${res.orderId} успешно создан`)}`)
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E8DCC8] pb-4">
        <div>
          <span className="text-xs uppercase tracking-wider text-[#8C7E72] font-mono block">
            Вручную (телефон / мессенджер / шоурум)
          </span>
          <h1 className="text-2xl sm:text-3xl font-light font-serif">Создать заказ</h1>
        </div>

        <Link
          href={`${adminBase}/orders`}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-[#E8DCC8] bg-white hover:border-[#2C2416] text-xs font-medium transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>К списку заказов</span>
        </Link>
      </div>

      {sp.error && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs sm:text-sm">
          {sp.error}
        </div>
      )}

      <form action={handleAdminCreateAction} className="bg-white/85 border border-[#E8DCC8] rounded-2xl p-5 sm:p-7 shadow-sm space-y-6">
        {/* Товар и стоимость */}
        <div className="space-y-4 border-b border-[#E8DCC8]/70 pb-5">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-[#C17B5C] font-mono">
            1. Изделие и стоимость
          </h2>

          <div className="grid sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs text-[#8C7E72] mb-1">Товар из каталога</label>
              <select
                name="productId"
                defaultValue=""
                className="w-full bg-[#FAF7F2]/50 border border-[#E8DCC8] rounded-xl px-3.5 py-2.5 text-sm"
              >
                <option value="custom">Индивидуальный дизайн / ручной заказ</option>
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} — {p.price} Br
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs text-[#8C7E72] mb-1">Количество *</label>
              <input
                name="quantity"
                type="number"
                min={1}
                max={100}
                defaultValue={1}
                required
                className="w-full bg-[#FAF7F2]/50 border border-[#E8DCC8] rounded-xl px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-[#8C7E72] mb-1">
                Название изделия (если выбран ручной заказ)
              </label>
              <input
                name="customProductName"
                placeholder="Напр., Светильник по эскизу заказчика"
                className="w-full bg-[#FAF7F2]/50 border border-[#E8DCC8] rounded-xl px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs text-[#8C7E72] mb-1">
                Сумма заказа, Br (переопределить вручную)
              </label>
              <input
                name="manualTotalPrice"
                type="number"
                step="0.01"
                min="0"
                placeholder="Если не заполнено — посчитает по каталогу"
                className="w-full bg-[#FAF7F2]/50 border border-[#E8DCC8] rounded-xl px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>
        </div>

        {/* Клиент */}
        <div className="space-y-4 border-b border-[#E8DCC8]/70 pb-5">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-[#C17B5C] font-mono">
            2. Данные покупателя
          </h2>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-[#8C7E72] mb-1">Имя покупателя *</label>
              <input
                name="customerName"
                required
                placeholder="Иван"
                className="w-full bg-[#FAF7F2]/50 border border-[#E8DCC8] rounded-xl px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs text-[#8C7E72] mb-1">Телефон *</label>
              <input
                name="customerPhone"
                required
                placeholder="+375 (29) 000-00-00"
                className="w-full bg-[#FAF7F2]/50 border border-[#E8DCC8] rounded-xl px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs text-[#8C7E72] mb-1">Telegram (опционально)</label>
              <input
                name="customerTelegram"
                placeholder="@username"
                className="w-full bg-[#FAF7F2]/50 border border-[#E8DCC8] rounded-xl px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs text-[#8C7E72] mb-1">Email (опционально)</label>
              <input
                name="customerEmail"
                type="email"
                placeholder="client@example.com"
                className="w-full bg-[#FAF7F2]/50 border border-[#E8DCC8] rounded-xl px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>
        </div>

        {/* Доставка */}
        <div className="space-y-4 border-b border-[#E8DCC8]/70 pb-5">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-[#C17B5C] font-mono">
            3. Доставка и оттенок
          </h2>

          <div className="grid sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs text-[#8C7E72] mb-1">Способ получения *</label>
              <select
                name="deliveryMethod"
                defaultValue="pickup"
                className="w-full bg-[#FAF7F2]/50 border border-[#E8DCC8] rounded-xl px-3.5 py-2.5 text-sm"
              >
                <option value="pickup">Самовывоз (Минск)</option>
                <option value="courier_minsk">Курьер по Минску</option>
                <option value="post_belarus">Европочта / Белпочта</option>
                <option value="cdek_russia">СДЭК (Россия)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs text-[#8C7E72] mb-1">Тип получения</label>
              <select
                name="deliverySubtype"
                defaultValue="door"
                className="w-full bg-[#FAF7F2]/50 border border-[#E8DCC8] rounded-xl px-3.5 py-2.5 text-sm"
              >
                <option value="door">До двери</option>
                <option value="pvz">ПВЗ / Отделение</option>
                <option value="showroom">Шоурум</option>
              </select>
            </div>

            <div>
              <label className="block text-xs text-[#8C7E72] mb-1">Цвет / оттенок</label>
              <input
                name="colorPreference"
                placeholder="Напр., белый матовый"
                className="w-full bg-[#FAF7F2]/50 border border-[#E8DCC8] rounded-xl px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-[#8C7E72] mb-1">Адрес доставки / отделение ПВЗ</label>
            <input
              name="deliveryAddress"
              placeholder="г. Минск, ул. Примерная 5, кв. 10 или номер ПВЗ"
              className="w-full bg-[#FAF7F2]/50 border border-[#E8DCC8] rounded-xl px-3.5 py-2.5 text-sm"
            />
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-[#8C7E72] mb-1">Стоимость доставки</label>
              <input
                name="deliveryCost"
                type="number"
                step="0.01"
                placeholder="0 для самовывоза, 10 для Минска..."
                className="w-full bg-[#FAF7F2]/50 border border-[#E8DCC8] rounded-xl px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-[#8C7E72] mb-1">Валюта доставки</label>
              <input
                name="deliveryCurrency"
                defaultValue="BYN"
                className="w-full bg-[#FAF7F2]/50 border border-[#E8DCC8] rounded-xl px-3.5 py-2.5 text-sm font-mono"
              />
            </div>
          </div>
        </div>

        {/* Управление и примечания */}
        <div className="space-y-4">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-[#C17B5C] font-mono">
            4. Статус и заметка мастера
          </h2>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-[#8C7E72] mb-1">Статус заказа *</label>
              <select
                name="status"
                defaultValue="new"
                className="w-full bg-[#FAF7F2]/50 border border-[#E8DCC8] rounded-xl px-3.5 py-2.5 text-sm"
              >
                <option value="new">Новый</option>
                <option value="in_progress">В работе / 3D-печать</option>
                <option value="ready">Готов к выдаче</option>
                <option value="completed">Выдан / Завершён</option>
                <option value="cancelled">Отменён</option>
              </select>
            </div>

            <div>
              <label className="block text-xs text-[#8C7E72] mb-1">Трек-номер отправления</label>
              <input
                name="trackingNumber"
                placeholder="СДЭК / Белпочта трек-код"
                className="w-full bg-[#FAF7F2]/50 border border-[#E8DCC8] rounded-xl px-3.5 py-2.5 text-sm font-mono"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-[#8C7E72] mb-1">Комментарий клиента</label>
            <textarea
              name="comment"
              rows={2}
              placeholder="Пожелания заказчика по температуре света, упаковке..."
              className="w-full bg-[#FAF7F2]/50 border border-[#E8DCC8] rounded-xl px-3.5 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs text-[#8C7E72] mb-1">Внутренняя заметка мастера</label>
            <textarea
              name="adminNote"
              rows={2}
              placeholder="Номер стола печати, используемый филамент, предоплата..."
              className="w-full bg-[#FAF7F2]/50 border border-[#E8DCC8] rounded-xl px-3.5 py-2 text-sm"
            />
          </div>
        </div>

        <div className="pt-2 flex items-center gap-3">
          <SubmitButton
            pendingText="Создание заказа..."
            className="inline-flex items-center gap-2 px-8 py-3 rounded-full bg-[#2C2416] hover:bg-[#C17B5C] text-[#FAF7F2] text-xs uppercase tracking-wider font-medium transition-colors"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Создать заказ</span>
          </SubmitButton>
          <Link
            href={`${adminBase}/orders`}
            className="text-xs text-[#8C7E72] hover:text-[#2C2416] underline px-2"
          >
            Отмена
          </Link>
        </div>
      </form>
    </div>
  )
}
