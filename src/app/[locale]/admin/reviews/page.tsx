import Link from "next/link"
import { redirect } from "next/navigation"
import { Check, Star, Trash2, X } from "lucide-react"
import {
  approveAllPendingReviews,
  deleteReview,
  getAdminReviews,
  moderateReview,
} from "@/actions/products"
import { ConfirmButton, SubmitButton } from "@/components/admin-controls"
import type { ReviewStatus } from "@/lib/supabase"

export const dynamic = "force-dynamic"

export default async function AdminReviewsPage({
  params,
  searchParams,
}: {
  params: { locale?: string }
  searchParams: { reviewTab?: string; status?: string }
}) {
  const safeLocale = params.locale?.replace(/[^a-zA-Z-]/g, "") || ""
  const adminBase = safeLocale ? `/${safeLocale}/admin` : "/admin"
  const catalogBase = safeLocale ? `/${safeLocale}/catalog` : "/catalog"
  const sp = searchParams

  const reviewTab: ReviewStatus | "all" =
    sp.reviewTab === "approved" || sp.reviewTab === "rejected" || sp.reviewTab === "all"
      ? sp.reviewTab
      : "pending"

  const reviewData = await getAdminReviews(reviewTab)

  async function moderateReviewAction(formData: FormData) {
    "use server"
    const id = String(formData.get("id") ?? "")
    const status = String(formData.get("status") ?? "") as ReviewStatus
    const tab = String(formData.get("tab") ?? "pending")

    try {
      await moderateReview(id, status)
    } catch {
      void 0
    }

    redirect(`${adminBase}/reviews?reviewTab=${tab}&status=Статус+обновлён`)
  }

  async function approveAllAction() {
    "use server"
    let count = 0
    try {
      count = await approveAllPendingReviews()
    } catch {
      void 0
    }
    redirect(`${adminBase}/reviews?reviewTab=approved&status=Одобрено+отзывов:+${count}`)
  }

  async function deleteReviewAction(formData: FormData) {
    "use server"
    const id = String(formData.get("id") ?? "")
    const tab = String(formData.get("tab") ?? "pending")

    try {
      await deleteReview(id)
    } catch {
      void 0
    }

    redirect(`${adminBase}/reviews?reviewTab=${tab}&status=Отзыв+удалён`)
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E8DCC8] pb-4">
        <div>
          <span className="text-xs uppercase tracking-wider text-[#8C7E72] font-mono block">
            Премодерация
          </span>
          <h1 className="text-2xl sm:text-3xl font-light font-serif">Оценки и отзывы</h1>
        </div>

        {reviewData.counts.pending > 0 && (
          <form action={approveAllAction}>
            <ConfirmButton
              message={`Одобрить все ожидающие отзывы (${reviewData.counts.pending} шт.)?`}
              pendingText="Одобрение..."
              className="inline-flex items-center gap-1.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-full px-4 py-2 text-xs transition-colors"
            >
              <Check className="w-3.5 h-3.5" />
              Одобрить все ({reviewData.counts.pending})
            </ConfirmButton>
          </form>
        )}
      </div>

      {sp.status && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs">
          {sp.status}
        </div>
      )}

      {/* Вкладки */}
      <div className="flex flex-wrap gap-2 text-xs">
        {(
          [
            ["pending", `Ожидают (${reviewData.counts.pending})`],
            ["approved", `Одобренные (${reviewData.counts.approved})`],
            ["rejected", `Отклонённые (${reviewData.counts.rejected})`],
            ["all", `Все (${reviewData.counts.total})`],
          ] as const
        ).map(([key, label]) => (
          <Link
            key={key}
            href={`${adminBase}/reviews?reviewTab=${key}`}
            className={`px-3.5 py-1.5 rounded-full border transition-colors ${
              reviewTab === key
                ? "bg-[#2C2416] text-[#FAF7F2] border-[#2C2416]"
                : "bg-white border-[#E8DCC8] text-[#6B5D4F] hover:border-[#C17B5C]"
            }`}
          >
            {label}
          </Link>
        ))}
      </div>

      {reviewData.reviews.length === 0 ? (
        <div className="p-12 text-center text-sm text-[#8C7E72] bg-white/70 border border-[#E8DCC8] rounded-2xl">
          В этой вкладке пока нет отзывов.
        </div>
      ) : (
        <div className="divide-y divide-[#E8DCC8]/70 border border-[#E8DCC8] rounded-2xl overflow-hidden bg-white shadow-sm">
          {reviewData.reviews.map((rev) => (
            <div
              key={rev.id}
              className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1.5 min-w-0">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span
                    className={`px-2 py-0.5 rounded-full font-mono text-[10px] uppercase ${
                      rev.status === "approved"
                        ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                        : rev.status === "rejected"
                          ? "bg-red-50 text-red-700 border border-red-200"
                          : "bg-amber-50 text-amber-800 border border-amber-200"
                    }`}
                  >
                    {rev.status === "approved"
                      ? "Одобрен"
                      : rev.status === "rejected"
                        ? "Отклонён"
                        : "Ожидает"}
                  </span>

                  <span className="inline-flex items-center gap-0.5 text-[#C17B5C]">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star
                        key={i}
                        className={`w-3.5 h-3.5 ${
                          i < rev.rating ? "fill-[#C17B5C] text-[#C17B5C]" : "text-[#E8DCC8]"
                        }`}
                      />
                    ))}
                  </span>

                  <span className="font-semibold text-[#2C2416]">{rev.authorName}</span>
                  <span className="text-[#8C7E72] font-mono">
                    {new Date(rev.createdAt).toLocaleDateString("ru-RU")}
                  </span>
                  <Link
                    href={`${catalogBase}/${rev.productId}`}
                    target="_blank"
                    className="underline text-[#6B5D4F] hover:text-[#C17B5C]"
                  >
                    {rev.productName ?? `Товар #${rev.productId}`}
                  </Link>
                </div>

                {rev.comment ? (
                  <p className="text-sm text-[#2C2416] leading-relaxed">{rev.comment}</p>
                ) : (
                  <p className="text-xs italic text-[#8C7E72]">Только оценка без комментария</p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 flex-shrink-0">
                {rev.status !== "approved" && (
                  <form action={moderateReviewAction}>
                    <input type="hidden" name="id" value={rev.id} />
                    <input type="hidden" name="status" value="approved" />
                    <input type="hidden" name="tab" value={reviewTab} />
                    <SubmitButton
                      pendingText="..."
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100"
                    >
                      <Check className="w-3.5 h-3.5" /> Одобрить
                    </SubmitButton>
                  </form>
                )}

                {rev.status !== "rejected" && (
                  <form action={moderateReviewAction}>
                    <input type="hidden" name="id" value={rev.id} />
                    <input type="hidden" name="status" value="rejected" />
                    <input type="hidden" name="tab" value={reviewTab} />
                    <SubmitButton
                      pendingText="..."
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs bg-[#F4EFEA] text-[#6B5D4F] border border-[#E8DCC8] hover:border-[#2C2416]"
                    >
                      <X className="w-3.5 h-3.5" /> Отклонить
                    </SubmitButton>
                  </form>
                )}

                <form action={deleteReviewAction}>
                  <input type="hidden" name="id" value={rev.id} />
                  <input type="hidden" name="tab" value={reviewTab} />
                  <ConfirmButton
                    message="Удалить этот отзыв навсегда?"
                    pendingText="..."
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs bg-red-50 text-red-700 border border-red-200 hover:bg-red-100"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Удалить
                  </ConfirmButton>
                </form>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
