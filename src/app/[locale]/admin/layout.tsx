import { redirect } from "next/navigation"
import { getAdminOrders } from "@/actions/orders"
import { getAdminReviews, getAdminSession, logoutAdmin } from "@/actions/products"
import AdminLoginForm from "@/components/admin/admin-login-form"
import AdminNav from "@/components/admin/admin-nav"

export const dynamic = "force-dynamic"

export default async function AdminLayout({
  children,
  params,
}: {
  children: React.ReactNode
  params: { locale?: string }
}) {
  const safeLocale = params.locale?.replace(/[^a-zA-Z-]/g, "") || ""
  const adminBase = safeLocale ? `/${safeLocale}/admin` : "/admin"
  const catalogBase = safeLocale ? `/${safeLocale}/catalog` : "/catalog"

  const session = await getAdminSession()

  // Если сессии нет — сразу отображаем форму авторизации
  if (!session) {
    return <AdminLoginForm locale={safeLocale} />
  }

  // Загружаем счётчики для бэйджей в меню
  const [ordersRes, reviewsRes] = await Promise.all([
    getAdminOrders("new").catch(() => ({ counts: { new: 0 } })),
    getAdminReviews("pending").catch(() => ({ counts: { pending: 0 } })),
  ])

  async function logoutAction() {
    "use server"
    await logoutAdmin("local")
    redirect(adminBase)
  }

  async function logoutAllAction() {
    "use server"
    await logoutAdmin("global")
    redirect(adminBase)
  }

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#2C2416] flex flex-col lg:flex-row selection:bg-[#C17B5C]/20">
      <AdminNav
        adminBase={adminBase}
        catalogBase={catalogBase}
        email={session.email ?? "admin"}
        newOrdersCount={ordersRes.counts.new}
        pendingReviewsCount={reviewsRes.counts.pending}
        logoutAction={logoutAction}
        logoutAllAction={logoutAllAction}
      />

      <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto w-full">
        {children}
      </main>
    </div>
  )
}
