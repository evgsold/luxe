"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  ExternalLink,
  History,
  LayoutDashboard,
  LogOut,
  MessageSquare,
  Package,
  PlusCircle,
  ShieldCheck,
  ShoppingBag,
} from "lucide-react"

export interface AdminNavProps {
  adminBase: string
  catalogBase: string
  email: string
  newOrdersCount: number
  pendingReviewsCount: number
  logoutAction: () => Promise<void>
  logoutAllAction: () => Promise<void>
}

export default function AdminNav({
  adminBase,
  catalogBase,
  email,
  newOrdersCount,
  pendingReviewsCount,
  logoutAction,
  logoutAllAction,
}: AdminNavProps) {
  const pathname = usePathname()

  const links = [
    {
      href: adminBase,
      label: "Обзор",
      icon: LayoutDashboard,
      exact: true,
      badge: null,
    },
    {
      href: `${adminBase}/products`,
      label: "Товары",
      icon: Package,
      exact: false,
      badge: null,
    },
    {
      href: `${adminBase}/products/editor`,
      label: "Новый товар",
      icon: PlusCircle,
      exact: true,
      badge: null,
    },
    {
      href: `${adminBase}/orders`,
      label: "Заказы",
      icon: ShoppingBag,
      exact: false,
      badge: newOrdersCount > 0 ? newOrdersCount : null,
    },
    {
      href: `${adminBase}/reviews`,
      label: "Отзывы",
      icon: MessageSquare,
      exact: false,
      badge: pendingReviewsCount > 0 ? pendingReviewsCount : null,
    },
  ]

  const isLinkActive = (href: string, exact: boolean) => {
    if (exact) return pathname === href
    return pathname.startsWith(href)
  }

  return (
    <>
      <header className="lg:hidden sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-[#E8DCC8] px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="w-7 h-7 rounded-full bg-[#2C2416] text-[#FAF7F2] flex items-center justify-center">
            <ShieldCheck className="w-4 h-4 text-[#C17B5C]" />
          </span>
          <span className="font-serif font-medium text-sm">3d fabriq · Admin</span>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href={catalogBase}
            className="p-2 rounded-lg border border-[#E8DCC8] text-[#6B5D4F]"
            title="Каталог"
          >
            <ExternalLink className="w-3.5 h-3.5" />
          </Link>
          <form action={logoutAction}>
            <button
              type="submit"
              className="p-2 rounded-lg bg-[#2C2416] text-[#FAF7F2]"
              title="Выйти"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>
      </header>

      <nav className="lg:hidden sticky top-[53px] z-20 bg-[#FAF7F2] border-b border-[#E8DCC8] px-3 py-2 flex items-center gap-1.5 overflow-x-auto scrollbar-none">
        {links.map((link) => {
          const active = isLinkActive(link.href, link.exact)
          const Icon = link.icon
          return (
            <Link
              key={link.href}
              href={link.href}
              className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-medium flex items-center gap-1.5 transition-colors ${
                active
                  ? "bg-[#2C2416] text-[#FAF7F2]"
                  : "bg-white border border-[#E8DCC8] text-[#6B5D4F]"
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{link.label}</span>
              {link.badge !== null && (
                <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-[#C17B5C] text-[#FAF7F2] font-mono">
                  {link.badge}
                </span>
              )}
            </Link>
          )
        })}
      </nav>

      <aside className="hidden lg:flex flex-col justify-between w-64 shrink-0 bg-white/70 border-r border-[#E8DCC8] sticky top-0 h-screen p-5">
        <div className="space-y-6">
          <div className="space-y-1">
            <div className="flex items-center gap-2.5">
              <span className="w-8 h-8 rounded-full bg-[#2C2416] text-[#FAF7F2] flex items-center justify-center">
                <ShieldCheck className="w-4 h-4 text-[#C17B5C]" />
              </span>
              <div>
                <h1 className="font-serif text-base font-medium leading-none">3d fabriq</h1>
                <p className="text-[10px] font-mono text-[#8C7E72] mt-0.5">Админ-панель</p>
              </div>
            </div>
            <p className="text-[11px] font-mono text-[#8C7E72] truncate pt-2">{email}</p>
          </div>

          <nav className="space-y-1">
            {links.map((link) => {
              const active = isLinkActive(link.href, link.exact)
              const Icon = link.icon
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-medium transition-all ${
                    active
                      ? "bg-[#2C2416] text-[#FAF7F2] shadow-sm"
                      : "text-[#6B5D4F] hover:bg-[#FAF7F2] hover:text-[#2C2416]"
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="w-4 h-4" />
                    <span>{link.label}</span>
                  </span>
                  {link.badge !== null && (
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-mono ${
                        active
                          ? "bg-[#C17B5C] text-[#FAF7F2]"
                          : "bg-[#C17B5C]/15 text-[#C17B5C]"
                      }`}
                    >
                      {link.badge}
                    </span>
                  )}
                </Link>
              )
            })}
          </nav>
        </div>

        <div className="space-y-2 pt-4 border-t border-[#E8DCC8]/70 text-xs">
          <Link
            href={catalogBase}
            className="w-full flex items-center justify-between px-3.5 py-2 rounded-xl border border-[#E8DCC8] hover:border-[#2C2416] text-[#6B5D4F] hover:text-[#2C2416] transition-colors"
          >
            <span>В каталог</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </Link>

          <form action={logoutAllAction}>
            <button
              type="submit"
              className="w-full text-left px-3.5 py-1.5 text-[11px] text-[#8C7E72] hover:text-red-700 transition-colors"
            >
              Завершить сессии везде
            </button>
          </form>

          <form action={logoutAction}>
            <button
              type="submit"
              className="w-full flex items-center justify-center gap-2 px-3.5 py-2 rounded-xl bg-[#2C2416] hover:bg-[#C17B5C] text-[#FAF7F2] transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Выйти</span>
            </button>
          </form>
        </div>
      </aside>
    </>
  )
}
