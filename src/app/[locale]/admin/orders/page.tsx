import Link from "next/link"
import { redirect } from "next/navigation"
import { deleteOrder, getAdminOrders, updateOrderStatus } from "@/actions/orders"
import { ConfirmButton, SubmitButton } from "@/components/admin-controls"
import type { OrderStatus } from "@/lib/supabase"

export const dynamic = "force-dynamic"

const DELIVERY_LABELS: Record<string, string> = {
  pickup: "Самовывоз (Минск)",
  courier_minsk: "Курьер по Минску",
  post_belarus: "Европочта / Белпочта",
  cdek_russia: "СДЭК (Россия)",
}

export default async function AdminOrdersPage({
  params,
  searchParams,
}: {
  params: { locale?: string }
  searchParams: { orderTab?: string; status?: string; error?: string }
}) {
  const safeLocale = params.locale?.replace(/[^a-zA-Z-]/g, "") || ""
  const adminBase = safeLocale ? `/${safeLocale}/admin` : "/admin"
  const trackBase = safeLocale ? `/${safeLocale}/track` : "/track"
  const sp = searchParams

  const orderTab: OrderStatus | "all" =
    sp.orderTab === "new" ||
    sp.orderTab === "in_progress" ||
    sp.orderTab === "ready" ||
    sp.orderTab === "completed" ||
    sp.orderTab === "cancelled"
      ? sp.orderTab
      : "all"

  const orderData = await getAdminOrders(orderTab)

  async function updateOrderAction(formData: FormData) {
    "use server"
    const id = String(formData.get("id") ?? "")
    const status = String(formData.get("status") ?? "") as OrderStatus
    const adminNote = String(formData.get("adminNote") ?? "")
    const trackingNumber = String(formData.get("trackingNumber") ?? "")
    const tab = String(formData.get("tab") ?? "all")

    try {
      await updateOrderStatus(id, status, adminNote, trackingNumber)
    } catch {
      void 0
    }

    redirect(`${adminBase}/orders?orderTab=${tab}&status=Заказ+обновлён`)
  }

  async function deleteOrderAction(formData: FormData) {
    "use server"
    const id = String(formData.get("id") ?? "")
    const tab = String(formData.get("tab") ?? "all")

    try {
      await deleteOrder(id)
    } catch {
      void 0
    }

    redirect(`${adminBase}/orders?orderTab=${tab}&status=Заказ+удалён`)
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E8DCC8] pb-4">
        <div>
          <span className="text-xs uppercase tracking-wider text-[#8C7E72] font-mono block">
            Входящие заявки
          </span>
          <h1 className="text-2xl sm:text-3xl font-light font-serif">
            Заказы ({orderData.counts.all}) · Новых: {orderData.counts.new}
          </h1>
        </div>

        {/* Вкладки по статусам */}
        <div className="flex flex-wrap gap-1.5 text-xs">
          {(
            [
              ["all", `Все (${orderData.counts.all})`],
              ["new", `Новые (${orderData.counts.new})`],
              ["in_progress", `В работе (${orderData.counts.in_progress})`],
              ["ready", `Готовы (${orderData.counts.ready})`],
              ["completed", `Выданы (${orderData.counts.completed})`],
              ["cancelled", `Отменены (${orderData.counts.cancelled})`],
            ] as const
          ).map(([key, label]) => (
            <Link
              key={key}
              href={`${adminBase}/orders?orderTab=${key}`}
              className={`px-3 py-1.5 rounded-full border transition-colors ${
                orderTab === key
                  ? "bg-[#2C2416] text-[#FAF7F2] border-[#2C2416]"
                  : "bg-white border-[#E8DCC8] text-[#6B5D4F] hover:border-[#C17B5C]"
              }`}
            >
              {label}
            </Link>
          ))}
        </div>
      </div>

      {sp.status && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs">
          {sp.status}
        </div>
      )}

      {orderData.orders.length === 0 ? (
        <div className="p-12 text-center text-sm text-[#8C7E72] bg-white/70 border border-[#E8DCC8] rounded-2xl">
          Заказов в этом статусе нет.
        </div>
      ) : (
        <div className="space-y-4">
          {orderData.orders.map((ord) => (
            <div
              key={ord.id}
              className="border border-[#E8DCC8] rounded-2xl p-4 sm:p-5 bg-white shadow-sm space-y-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="space-y-1.5 text-sm min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs text-[#8C7E72]">#{ord.id}</span>
                    {ord.trackingCode && (
                      <Link
                        href={`${trackBase}?code=${encodeURIComponent(ord.trackingCode)}`}
                        target="_blank"
                        className="font-mono text-[11px] px-2 py-0.5 rounded bg-[#FAF7F2] border border-[#E8DCC8] text-[#2C2416] hover:border-[#C17B5C]"
                        title="Открыть трекинг для клиента"
                      >
                        {ord.trackingCode}
                      </Link>
                    )}
                    <span className="font-serif text-lg font-medium">
                      {ord.productName} × {ord.quantity}
                    </span>
                    {ord.totalPrice !== null && (
                      <span className="font-semibold text-[#C17B5C]">
                        {ord.totalPrice.toLocaleString("ru-RU")} Br
                      </span>
                    )}
                    <span className="text-xs font-mono text-[#8C7E72]">
                      {new Date(ord.createdAt).toLocaleString("ru-RU")}
                    </span>
                  </div>

                  <div className="text-xs text-[#6B5D4F] flex flex-wrap gap-x-4 gap-y-1">
                    <span>Клиент: <b className="text-[#2C2416]">{ord.customerName}</b></span>
                    <span>Тел: <b className="text-[#2C2416]">{ord.customerPhone}</b></span>
                    {ord.customerTelegram && <span>TG: {ord.customerTelegram}</span>}
                    {ord.customerEmail && <span>Email: {ord.customerEmail}</span>}
                  </div>

                  <div className="text-xs text-[#6B5D4F]">
                    Доставка: <b>{DELIVERY_LABELS[ord.deliveryMethod] ?? ord.deliveryMethod}</b>
                    {ord.deliverySubtype === "pvz" ? " (до ПВЗ)" : ord.deliverySubtype === "door" ? " (до двери)" : ""}
                    {ord.deliveryCost !== null &&
                      ` · ${ord.deliveryCost === 0 ? "Бесплатно" : `${ord.deliveryCost} ${ord.deliveryCurrency}`}`}
                    {ord.deliveryMethod !== "pickup" && ord.deliveryAddress ? ` · ${ord.deliveryAddress}` : ""}
                    {ord.colorPreference ? ` · Цвет: ${ord.colorPreference}` : ""}
                  </div>

                  {ord.comment && (
                    <p className="text-xs bg-[#FAF7F2] p-2.5 rounded-lg border border-[#E8DCC8]/60">
                      {ord.comment}
                    </p>
                  )}

                  {ord.referenceImages.length > 0 && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {ord.referenceImages.map((url) => (
                        <a key={url} href={url} target="_blank" rel="noopener noreferrer">
                          <img
                            src={url}
                            alt="Референс"
                            className="w-16 h-16 object-cover rounded-lg border border-[#E8DCC8]"
                          />
                        </a>
                      ))}
                    </div>
                  )}
                </div>

                {/* Форма смены статуса и трек-номера */}
                <div className="flex flex-col gap-2 w-full sm:w-[240px]">
                  <form action={updateOrderAction} className="space-y-2">
                    <input type="hidden" name="id" value={ord.id} />
                    <input type="hidden" name="tab" value={orderTab} />
                    <select
                      name="status"
                      defaultValue={ord.status}
                      className="w-full border border-[#E8DCC8] rounded-lg px-2.5 py-1.5 text-xs bg-white"
                    >
                      <option value="new">Новый</option>
                      <option value="in_progress">В работе / печати</option>
                      <option value="ready">Готов к выдаче</option>
                      <option value="completed">Выдан / Завершён</option>
                      <option value="cancelled">Отменён</option>
                    </select>
                    <input
                      name="trackingNumber"
                      defaultValue={ord.trackingNumber}
                      placeholder="Трек-номер (СДЭК/почта)..."
                      className="w-full border border-[#E8DCC8] rounded-lg px-2.5 py-1.5 text-xs bg-white font-mono"
                    />
                    <input
                      name="adminNote"
                      defaultValue={ord.adminNote}
                      placeholder="Заметка мастера..."
                      className="w-full border border-[#E8DCC8] rounded-lg px-2.5 py-1.5 text-xs bg-white"
                    />
                    <SubmitButton
                      pendingText="..."
                      className="w-full bg-[#2C2416] hover:bg-[#C17B5C] text-[#FAF7F2] rounded-lg py-1.5 text-xs transition-colors"
                    >
                      Сохранить статус
                    </SubmitButton>
                  </form>

                  <form action={deleteOrderAction}>
                    <input type="hidden" name="id" value={ord.id} />
                    <input type="hidden" name="tab" value={orderTab} />
                    <ConfirmButton
                      message={`Удалить заказ #${ord.id} и его фото?`}
                      pendingText="..."
                      className="w-full border border-red-200 bg-red-50 text-red-700 hover:bg-red-100 rounded-lg py-1.5 text-xs transition-colors"
                    >
                      Удалить заказ
                    </ConfirmButton>
                  </form>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
