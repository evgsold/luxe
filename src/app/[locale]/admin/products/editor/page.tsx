import Link from "next/link"
import { redirect } from "next/navigation"
import { ExternalLink, ImagePlus, Star, Trash2 } from "lucide-react"
import {
  createProduct,
  deleteProductImage,
  getCatalogStats,
  getProductById,
  makePrimaryProductImage,
  updateProduct,
} from "@/actions/products"
import { ConfirmButton, SubmitButton } from "@/components/admin-controls"

export const dynamic = "force-dynamic"

export default async function AdminProductEditorPage({
  params,
  searchParams,
}: {
  params: { locale?: string }
  searchParams: { id?: string; status?: string; error?: string }
}) {
  const safeLocale = params.locale?.replace(/[^a-zA-Z-]/g, "") || ""
  const adminBase = safeLocale ? `/${safeLocale}/admin` : "/admin"
  const catalogBase = safeLocale ? `/${safeLocale}/catalog` : "/catalog"
  const sp = searchParams

  const [stats, editProduct] = await Promise.all([
    getCatalogStats(),
    sp.id ? getProductById(sp.id) : Promise.resolve(undefined),
  ])

  async function createAction(formData: FormData) {
    "use server"
    let newId: number | null = null
    try {
      const created = await createProduct(formData)
      newId = created.id
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Ошибка создания"
      redirect(`${adminBase}/products/editor?error=${encodeURIComponent(msg)}`)
    }
    redirect(`${adminBase}/products/editor?id=${newId}&status=Товар+создан`)
  }

  async function updateAction(formData: FormData) {
    "use server"
    const id = String(formData.get("id") ?? "")
    try {
      await updateProduct(id, formData)
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Ошибка обновления"
      redirect(`${adminBase}/products/editor?id=${id}&error=${encodeURIComponent(msg)}`)
    }
    redirect(`${adminBase}/products/editor?id=${id}&status=Изменения+сохранены`)
  }

  async function makePrimaryImageAction(formData: FormData) {
    "use server"
    const id = String(formData.get("id") ?? "")
    const imageUrl = String(formData.get("imageUrl") ?? "")
    try {
      await makePrimaryProductImage(id, imageUrl)
    } catch {
      void 0
    }
    redirect(`${adminBase}/products/editor?id=${id}&status=Главное+фото+обновлено`)
  }

  async function deleteImageAction(formData: FormData) {
    "use server"
    const id = String(formData.get("id") ?? "")
    const imageUrl = String(formData.get("imageUrl") ?? "")
    try {
      await deleteProductImage(id, imageUrl)
    } catch {
      void 0
    }
    redirect(`${adminBase}/products/editor?id=${id}&status=Фото+удалено`)
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E8DCC8] pb-4">
        <div>
          <span className="text-xs uppercase tracking-wider text-[#8C7E72] font-mono block">
            {editProduct ? `Редактирование #${editProduct.id}` : "Новый светильник"}
          </span>
          <h1 className="text-2xl sm:text-3xl font-light font-serif">
            {editProduct ? editProduct.name : "Добавить светильник"}
          </h1>
        </div>

        <div className="flex items-center gap-3 text-xs">
          {editProduct && (
            <Link
              href={`${catalogBase}/${editProduct.id}`}
              className="inline-flex items-center gap-1 text-[#6B5D4F] hover:text-[#C17B5C] underline"
            >
              Смотреть на сайте <ExternalLink className="w-3 h-3" />
            </Link>
          )}
          <Link
            href={`${adminBase}/products`}
            className="border border-[#E8DCC8] rounded-full px-4 py-1.5 bg-white hover:border-[#2C2416]"
          >
            ← К списку товаров
          </Link>
        </div>
      </div>

      {sp.status && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs sm:text-sm">
          {sp.status}
        </div>
      )}
      {sp.error && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs sm:text-sm">
          {sp.error}
        </div>
      )}

      {/* Галерея текущих изображений при редактировании */}
      {editProduct && editProduct.images.length > 0 && (
        <section className="bg-white/80 border border-[#E8DCC8] rounded-2xl p-5 space-y-3">
          <span className="text-xs uppercase tracking-wider text-[#8C7E72] font-mono block">
            Фотографии светильника ({editProduct.images.length})
          </span>
          <div className="flex flex-wrap gap-3">
            {editProduct.images.map((url, idx) => (
              <div
                key={url}
                className="border border-[#E8DCC8] bg-[#FAF7F2] rounded-xl p-2 space-y-2 w-32"
              >
                <div className="relative aspect-square rounded-lg overflow-hidden bg-white">
                  <img src={url} alt="" className="w-full h-full object-cover" />
                  {idx === 0 && (
                    <span className="absolute top-1.5 left-1.5 px-2 py-0.5 bg-[#C17B5C] text-[#FAF7F2] text-[10px] rounded-full font-mono">
                      Главное
                    </span>
                  )}
                </div>

                <div className="flex flex-col gap-1 text-[11px]">
                  {idx !== 0 && (
                    <form action={makePrimaryImageAction}>
                      <input type="hidden" name="id" value={editProduct.id} />
                      <input type="hidden" name="imageUrl" value={url} />
                      <SubmitButton
                        pendingText="..."
                        className="w-full inline-flex items-center justify-center gap-1 py-1 rounded bg-white border border-[#E8DCC8] hover:border-[#C17B5C]"
                      >
                        <Star className="w-3 h-3" /> Главным
                      </SubmitButton>
                    </form>
                  )}
                  <form action={deleteImageAction}>
                    <input type="hidden" name="id" value={editProduct.id} />
                    <input type="hidden" name="imageUrl" value={url} />
                    <ConfirmButton
                      message="Удалить это фото из хранилища?"
                      pendingText="..."
                      className="w-full inline-flex items-center justify-center gap-1 py-1 rounded bg-red-50 text-red-700 hover:bg-red-100"
                    >
                      <Trash2 className="w-3 h-3" /> Удалить
                    </ConfirmButton>
                  </form>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Форма создания/редактирования */}
      <section className="bg-white/80 border border-[#E8DCC8] rounded-2xl p-5 sm:p-7 shadow-sm">
        <form
          key={editProduct?.id ?? "new"}
          action={editProduct ? updateAction : createAction}
          className="space-y-5"
        >
          {editProduct && <input type="hidden" name="id" value={editProduct.id} />}

          <datalist id="existing-categories">
            {stats.categoryList.map((cat) => (
              <option key={cat} value={cat} />
            ))}
          </datalist>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs text-[#8C7E72] mb-1">Название *</label>
              <input
                name="name"
                required
                maxLength={200}
                defaultValue={editProduct?.name ?? ""}
                placeholder="Напр., Баскет Лонг"
                className="w-full bg-white border border-[#E8DCC8] rounded-xl px-3.5 py-2 text-sm focus:outline-none focus:border-[#C17B5C]"
              />
            </div>

            <div>
              <label className="block text-xs text-[#8C7E72] mb-1">Категория *</label>
              <input
                name="category"
                required
                maxLength={100}
                list="existing-categories"
                defaultValue={editProduct?.category ?? "Светильники"}
                className="w-full bg-white border border-[#E8DCC8] rounded-xl px-3.5 py-2 text-sm focus:outline-none focus:border-[#C17B5C]"
              />
            </div>

            <div>
              <label className="block text-xs text-[#8C7E72] mb-1">Наличие</label>
              <select
                name="inStock"
                defaultValue={editProduct ? String(editProduct.inStock) : "true"}
                className="w-full bg-white border border-[#E8DCC8] rounded-xl px-3.5 py-2 text-sm focus:outline-none focus:border-[#C17B5C]"
              >
                <option value="true">В наличии в мастерской</option>
                <option value="false">Под заказ (от 3 дней)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs text-[#8C7E72] mb-1">Цена (Br) *</label>
              <input
                name="price"
                type="number"
                step="0.01"
                min="0"
                required
                defaultValue={editProduct?.price ?? ""}
                placeholder="120"
                className="w-full bg-white border border-[#E8DCC8] rounded-xl px-3.5 py-2 text-sm focus:outline-none focus:border-[#C17B5C]"
              />
            </div>

            <div>
              <label className="block text-xs text-[#8C7E72] mb-1">
                Старая цена (Br, для скидки)
              </label>
              <input
                name="oldPrice"
                type="number"
                step="0.01"
                min="0"
                defaultValue={editProduct?.oldPrice ?? ""}
                placeholder="Оставьте пустым, если без скидки"
                className="w-full bg-white border border-[#E8DCC8] rounded-xl px-3.5 py-2 text-sm focus:outline-none focus:border-[#C17B5C]"
              />
            </div>

            <div>
              <label className="flex items-center gap-1 text-xs text-[#8C7E72] mb-1">
                <ImagePlus className="w-3.5 h-3.5" />
                Фото (JPEG, PNG, WebP)
              </label>
              <input
                name="images"
                type="file"
                multiple
                accept="image/jpeg,image/png,image/webp,image/avif,image/gif"
                className="w-full bg-white border border-[#E8DCC8] rounded-xl px-3 py-1.5 text-xs"
              />
              {editProduct && (
                <select
                  name="imageMode"
                  defaultValue="append"
                  className="mt-1.5 w-full bg-white border border-[#E8DCC8] rounded-lg px-2.5 py-1 text-xs text-[#6B5D4F]"
                >
                  <option value="append">Добавить к текущим фото</option>
                  <option value="replace">Заменить все текущие фото</option>
                </select>
              )}
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-[#8C7E72] mb-1">Описание</label>
              <textarea
                name="description"
                rows={4}
                maxLength={5000}
                defaultValue={editProduct?.description ?? ""}
                placeholder="Описание светильника..."
                className="w-full bg-white border border-[#E8DCC8] rounded-xl px-3.5 py-2 text-sm focus:outline-none focus:border-[#C17B5C]"
              />
            </div>

            <div>
              <label className="block text-xs text-[#8C7E72] mb-1">
                Особенности (каждый пункт с новой строки)
              </label>
              <textarea
                name="features"
                rows={4}
                defaultValue={editProduct?.features.join("\n") ?? ""}
                placeholder={"Высота 30см, ширина 16*16см\nЦоколь Е27\nДоступна в разных цветах."}
                className="w-full bg-white border border-[#E8DCC8] rounded-xl px-3.5 py-2 text-sm focus:outline-none focus:border-[#C17B5C]"
              />
            </div>
          </div>

          <details className="border border-[#E8DCC8]/80 rounded-xl p-4 bg-[#FAF7F2]/50">
            <summary className="cursor-pointer text-xs uppercase tracking-wider text-[#6B5D4F] font-mono">
              Дополнительные характеристики (specifications)
            </summary>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 mt-4">
              <input
                name="specifications.brand"
                defaultValue={editProduct?.specifications.brand ?? ""}
                placeholder="Бренд"
                className="bg-white border border-[#E8DCC8] rounded-xl px-3 py-2 text-sm"
              />
              <input
                name="specifications.collection"
                defaultValue={editProduct?.specifications.collection ?? ""}
                placeholder="Коллекция"
                className="bg-white border border-[#E8DCC8] rounded-xl px-3 py-2 text-sm"
              />
              <input
                name="specifications.style"
                defaultValue={editProduct?.specifications.style ?? ""}
                placeholder="Стиль"
                className="bg-white border border-[#E8DCC8] rounded-xl px-3 py-2 text-sm"
              />
              <input
                name="specifications.room"
                defaultValue={editProduct?.specifications.room ?? ""}
                placeholder="Помещение"
                className="bg-white border border-[#E8DCC8] rounded-xl px-3 py-2 text-sm"
              />
              <input
                name="specifications.warranty"
                defaultValue={editProduct?.specifications.warranty ?? ""}
                placeholder="Гарантия"
                className="bg-white border border-[#E8DCC8] rounded-xl px-3 py-2 text-sm"
              />
              <input
                name="specifications.country"
                defaultValue={editProduct?.specifications.country ?? ""}
                placeholder="Страна производства"
                className="bg-white border border-[#E8DCC8] rounded-xl px-3 py-2 text-sm"
              />
            </div>
          </details>

          <div className="flex items-center gap-3">
            <SubmitButton
              pendingText={editProduct ? "Сохранение..." : "Создание..."}
              className="bg-[#2C2416] hover:bg-[#C17B5C] text-[#FAF7F2] rounded-full px-8 py-3 text-sm font-medium transition-colors"
            >
              {editProduct ? "Сохранить изменения" : "Создать товар"}
            </SubmitButton>
            <Link
              href={`${adminBase}/products`}
              className="text-xs text-[#8C7E72] hover:text-[#2C2416] underline"
            >
              Отмена
            </Link>
          </div>
        </form>
      </section>
    </div>
  )
}
