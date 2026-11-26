"use client"

import { useState } from "react"
import Link from "next/link"
import { ShieldCheck } from "lucide-react"
import { loginAdmin } from "@/actions/products"

export default function AdminLoginForm({ locale = "" }: { locale?: string }) {
  const [isPending, setIsPending] = useState(false)
  const [errorMsg, setErrorMsg] = useState("")

  const catalogHref = locale ? `/${locale}/catalog` : "/catalog"

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setIsPending(true)
    setErrorMsg("")

    const formData = new FormData(e.currentTarget)
    const res = await loginAdmin(formData)

    if (res.ok) {
      window.location.reload()
    } else {
      setErrorMsg(res.error ?? "Ошибка авторизации")
      setIsPending(false)
    }
  }

  return (
    <main className="min-h-screen bg-[#FAF7F2] text-[#2C2416] flex items-center justify-center p-4 sm:p-6 selection:bg-[#C17B5C]/20">
      <div className="w-full max-w-md bg-white/90 border border-[#E8DCC8] rounded-2xl p-6 sm:p-8 shadow-sm space-y-6">
        <div className="space-y-2 text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#F4EFEA] text-[#C17B5C] text-xs font-mono uppercase tracking-wider">
            <ShieldCheck className="w-3.5 h-3.5" />
            Защищённый вход
          </div>
          <h1 className="text-3xl font-light font-serif">3d fabriq · Admin</h1>
          <p className="text-xs sm:text-sm text-[#6B5D4F]">
            Доступ только для учётных записей с ролью администратора
          </p>
        </div>

        {errorMsg && (
          <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs sm:text-sm">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs uppercase tracking-wider text-[#8C7E72] mb-1.5 font-mono">
              Email
            </label>
            <input
              name="email"
              type="email"
              required
              autoComplete="email"
              placeholder="admin@example.com"
              className="w-full min-h-[46px] bg-white border border-[#E8DCC8] rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-[#C17B5C]"
            />
          </div>

          <div>
            <label className="block text-xs uppercase tracking-wider text-[#8C7E72] mb-1.5 font-mono">
              Пароль
            </label>
            <input
              name="password"
              type="password"
              required
              autoComplete="current-password"
              placeholder="••••••••"
              className="w-full min-h-[46px] bg-white border border-[#E8DCC8] rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-[#C17B5C]"
            />
          </div>

          <button
            type="submit"
            disabled={isPending}
            className="w-full min-h-[48px] bg-[#2C2416] hover:bg-[#C17B5C] disabled:opacity-50 text-[#FAF7F2] rounded-full py-3 text-sm font-medium transition-colors touch-manipulation"
          >
            {isPending ? "Проверка доступа..." : "Войти в панель"}
          </button>
        </form>

        <div className="text-center pt-2 border-t border-[#E8DCC8]/60">
          <Link href={catalogHref} className="text-xs text-[#6B5D4F] hover:text-[#C17B5C] underline">
            ← Вернуться в каталог
          </Link>
        </div>
      </div>
    </main>
  )
}
