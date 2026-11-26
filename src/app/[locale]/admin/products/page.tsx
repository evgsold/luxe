import Link from "next/link"
import { redirect } from "next/navigation"
import { Copy, Pencil, PlusCircle, Trash2 } from "lucide-react"
import {
  bulkApplyDiscount,
  bulkDeleteProducts,
  bulkResetDiscount,
  bulkUpdateCategory,
  bulkUpdateStock,
  deleteProduct,
  duplicateProduct,
  getAllProducts,
  getCatalogStats,
  toggleProductStock,
} from "@/actions/products"
import {
  BulkSubmitButton,
  ConfirmButton,
  SelectAllCheckbox,
  SubmitButton,
} from "@/components/admin-controls"

export const dynamic = "force-dynamic"

export default async function AdminProductsPage({
  params,
  searchParams,
}: {
  params: { locale?: string }
  searchParams: {
    q?: string
    category?: string
    stock?: string
    error?: string
    status?: string
  }
}) {
  const safeLocale = params.locale?.replace(/[^a-zA-Z-]/g, "") || ""
  const adminBase = safeLocale ? `/${safeLocale}/admin` : "/admin"
  const catalogBase = safeLocale ? `/${safeLocale}/catalog` : "/catalog"
  const sp = searchParams

  const [stats, filteredProducts] = await Promise.all([
    getCatalogStats(),
    getAllProducts({
      search: sp.q || undefined,
      category: sp.category || undefined,
      inStock: sp.stock === "in" ? true : sp.stock === "out" ? false : undefined,
      discountedOnly: sp.stock === "discount",
    }),
  ])

  async function toggleStockAction(formData: FormData) {
    "use server"
    const id = String(formData.get("id") ?? "")
    try {
      await toggleProductStock(id)
    } catch {
      void 0
    }
    redirect(`${adminBase}/products`)
  }

  async function duplicateAction(formData: FormData) {
    "use server"
    const id = String(formData.get("id") ?? "")
    let newId: number | null = null
    try {
      const copy = await duplicateProduct(id)
      newId = copy.id
    } catch {
      void 0
    }
    redirect(`${adminBase}/products/editor?id=${newId}&status=Копия+создана`)
  }

  async function deleteAction(formData: FormData) {
    "use server"
    const id = String(formData.get("id") ?? "")
    try {
      await deleteProduct(id)
    } catch {
      void 0
    }
    redirect(`${adminBase}/products?status=Товар+удалён`)
  }

  async function bulkAction(formData: FormData) {
    "use server"
    const ids = formData.getAll("ids").map(Number).filter((n) => Number.isSafeInteger(n) && n > 0)
    const op = String(formData.get("op") ?? "")
    const percent = Number(formData.get("percent") ?? 0)
    const bulkCategory = String(formData.get("bulkCategory") ?? "")

    try {
      if (ids.length === 0) throw new Error("Выберите хотя бы один товар")
      if (op === "stock_on") await bulkUpdateStock(ids, true)
      else if (op === "stock_off") await bulkUpdateStock(ids, false)
      else if (op === "discount") await bulkApplyDiscount(ids, percent)
      else if (op === "reset_discount") await bulkResetDiscount(ids)
      else if (op === "category") await bulkUpdateCategory(ids, bulkCategory)
      else if (op === "delete") await bulkDeleteProducts(ids)
    } catch {
      void 0
    }

    redirect(`${adminBase}/products`)
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E8DCC8] pb-4">
        <div>
          <span className="text-xs uppercase tracking-wider text-[#8C7E72] font-mono block">
            Каталог светильников
          </span>
          <h1 className="text-2xl sm:text-3xl font-light font-serif">
            Товары ({filteredProducts.length})
          </h1>
        </div>

        <Link
          href={`${adminBase}/products/editor`}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#2C2416] hover:bg-[#C17B5C] text-[#FAF7F2] text-xs font-medium transition-colors"
        >
          <PlusCircle className="w-3.5 h-3.5" />
          <span>Добавить светильник</span>
        </Link>
      </div>

      {sp.status && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs">
          {sp.status}
        </div>
      )}

      {/* Поиск, фильтры и массовые действия */}
      <div className="bg-white/80 border border-[#E8DCC8] rounded-2xl p-4 flex flex-col lg:flex-row gap-4 justify-between">
        <form method="GET" action={`${adminBase}/products`} className="flex flex-wrap gap-2 items-center">
          <input
            name="q"
            defaultValue={sp.q ?? ""}
            placeholder="Поиск по названию..."
            className="bg-white border border-[#E8DCC8] rounded-xl px-3 py-1.5 text-sm w-44"
          />
          <select
            name="category"
            defaultValue={sp.category ?? ""}
            className="bg-white border border-[#E8DCC8] rounded-xl px-3 py-1.5 text-sm"
          >
            <option value="">Все категории</option>
            {stats.categoryList.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <select
            name="stock"
            defaultValue={sp.stock ?? "all"}
            className="bg-white border border-[#E8DCC8] rounded-xl px-3 py-1.5 text-sm"
          >
            <option value="all">Любой статус</option>
            <option value="in">В наличии</option>
            <option value="out">Под заказ</option>
            <option value="discount">Со скидкой</option>
          </select>
          <button
            type="submit"
            className="border border-[#2C2416] text-[#2C2416] hover:bg-[#2C2416] hover:text-[#FAF7F2] rounded-xl px-3.5 py-1.5 text-sm transition-colors"
          >
            Найти
          </button>
          {(sp.q || sp.category || (sp.stock && sp.stock !== "all")) && (
            <Link href={`${adminBase}/products`} className="text-xs underline text-[#8C7E72] px-1">
              Сбросить
            </Link>
          )}
        </form>

        <form id="bulk-form" action={bulkAction} className="flex flex-wrap gap-2 items-center">
          <select
            name="op"
            className="bg-white border border-[#E8DCC8] rounded-xl px-3 py-1.5 text-sm"
          >
            <option value="">Массовые действия...</option>
            <option value="stock_on">Поставить «В наличии»</option>
            <option value="stock_off">Поставить «Под заказ»</option>
            <option value="discount">Сделать скидку (%)</option>
            <option value="reset_discount">Сбросить скидку</option>
            <option value="category">Сменить категорию</option>
            <option value="delete">Удалить выбранные</option>
          </select>
          <input
            name="percent"
            type="number"
            min="1"
            max="99"
            placeholder="%"
            className="bg-white border border-[#E8DCC8] rounded-xl px-2.5 py-1.5 text-sm w-16"
          />
          <input
            name="bulkCategory"
            placeholder="Категория"
            className="bg-white border border-[#E8DCC8] rounded-xl px-2.5 py-1.5 text-sm w-32"
          />
          <BulkSubmitButton className="bg-[#2C2416] hover:bg-[#C17B5C] text-[#FAF7F2] rounded-xl px-4 py-1.5 text-sm transition-colors" />
        </form>
      </div>

      {/* Список товаров */}
      <div className="bg-white/80 border border-[#E8DCC8] rounded-2xl overflow-hidden">
        <div className="px-4 py-3 border-b border-[#E8DCC8] bg-[#F4EFEA]/70 flex items-center justify-between text-xs uppercase tracking-wider text-[#8C7E72] font-mono">
          <label className="flex items-center gap-3 cursor-pointer">
            <SelectAllCheckbox className="rounded" />
            <span>Выбрать все ({filteredProducts.length})</span>
          </label>
          <span>Действия</span>
        </div>

        {filteredProducts.length === 0 ? (
          <div className="p-12 text-center text-sm text-[#8C7E72]">Товары не найдены</div>
        ) : (
          <div className="divide-y divide-[#E8DCC8]/70">
            {filteredProducts.map((p) => {
              const discount =
                p.oldPrice && p.oldPrice > p.price
                  ? Math.round(((p.oldPrice - p.price) / p.oldPrice) * 100)
                  : null

              return (
                <div
                  key={p.id}
                  className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[#FAF7F2]/60 transition-colors"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <input
                      type="checkbox"
                      name="ids"
                      value={p.id}
                      form="bulk-form"
                      className="flex-shrink-0"
                    />

                    <div className="w-14 h-14 rounded-xl overflow-hidden bg-[#F4EFEA] border border-[#E8DCC8] flex-shrink-0">
                      {p.images[0] ? (
                        <img src={p.images[0]} alt="" className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-[10px] text-[#8C7E72]">
                          Нет фото
                        </div>
                      )}
                    </div>

                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <Link
                          href={`${catalogBase}/${p.id}`}
                          className="font-medium font-serif text-base hover:text-[#C17B5C] truncate"
                        >
                          {p.name}
                        </Link>
                        <span className="text-[11px] font-mono text-[#8C7E72]">#{p.id}</span>
                        {discount && (
                          <span className="px-2 py-0.5 rounded-full bg-[#C17B5C] text-[#FAF7F2] text-[10px] font-mono">
                            -{discount}%
                          </span>
                        )}
                      </div>

                      <div className="text-xs text-[#6B5D4F] mt-0.5 flex flex-wrap gap-x-3 gap-y-1">
                        <span>{p.category}</span>
                        <span className="font-medium text-[#2C2416]">
                          {p.price} Br
                          {p.oldPrice && (
                            <span className="ml-1.5 line-through text-[#8C7E72] font-normal">
                              {p.oldPrice} Br
                            </span>
                          )}
                        </span>
                        <span className="text-[#8C7E72]">Фото: {p.images.length}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                    <form action={toggleStockAction}>
                      <input type="hidden" name="id" value={p.id} />
                      <SubmitButton
                        pendingText="..."
                        className={`px-3 py-1 rounded-full text-xs border transition-colors ${
                          p.inStock
                            ? "bg-emerald-50 border-emerald-200 text-emerald-800 hover:bg-emerald-100"
                            : "bg-[#F4EFEA] border-[#E8DCC8] text-[#6B5D4F] hover:border-[#2C2416]"
                        }`}
                      >
                        {p.inStock ? "В наличии" : "Под заказ"}
                      </SubmitButton>
                    </form>

                    <Link
                      href={`${adminBase}/products/editor?id=${p.id}`}
                      className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs border border-[#E8DCC8] bg-white hover:border-[#C17B5C]"
                    >
                      <Pencil className="w-3 h-3" /> Изменить
                    </Link>

                    <form action={duplicateAction}>
                      <input type="hidden" name="id" value={p.id} />
                      <SubmitButton
                        pendingText="..."
                        className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs border border-[#E8DCC8] bg-white hover:border-[#2C2416]"
                      >
                        <Copy className="w-3 h-3" /> Копия
                      </SubmitButton>
                    </form>

                    <form action={deleteAction}>
                      <input type="hidden" name="id" value={p.id} />
                      <ConfirmButton
                        message={`Удалить "${p.name}" и все его изображения?`}
                        pendingText="..."
                        className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs border border-red-200 bg-red-50 text-red-700 hover:bg-red-100"
                      >
                        <Trash2 className="w-3 h-3" /> Удалить
                      </ConfirmButton>
                    </form>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
