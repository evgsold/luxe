import { ArrowRight, CreditCard, FileCheck2, ShieldCheck, Truck } from "lucide-react"
import Link from "next/link"
import { getAllProducts } from "@/actions/products"
import PaymentLogos from "@/components/payment-logos"
import StructuredData from "@/components/StructuredData"
import { LEGAL_INFO } from "@/lib/legal"

export const dynamic = "force-dynamic"

export default async function HomePage({
  params = {},
}: {
  params?: { locale?: string }
}) {
  const safeLocale = params.locale?.replace(/[^a-zA-Z-]/g, "") || ""
  const prefix = safeLocale ? `/${safeLocale}` : ""
  const catalogHref = `${prefix}/catalog`
  const contactHref = `${prefix}/contact`
  const paymentHref = `${prefix}/payment`
  const trackHref = `${prefix}/track`

  const allProducts = await getAllProducts()
  const products = allProducts.slice(0, 3)
  const heroImage = allProducts[0]?.images?.[0] || "/uploads/photo_1_2026-11-18_21-10-00.jpg"

  const websiteData = {
    name: `${LEGAL_INFO.brandName} - Каталог авторского 3D-печатного освещения`,
    description:
      "Коллекция лаконичных светильников, созданных с помощью технологий 3D-печати. Экологичные материалы, чистые линии и мягкий свет.",
    url: LEGAL_INFO.siteUrl,
  }

  const organizationData = {
    name: LEGAL_INFO.brandName,
    url: LEGAL_INFO.siteUrl,
    logo: `${LEGAL_INFO.siteUrl}/logo.png`,
  }

  const values = [
    {
      num: "01",
      title: "Параметрический дизайн",
      desc: "Сложная биоморфическая пластика и мягкое рассеивание света, недостижимые в традиционном серийном производстве.",
    },
    {
      num: "02",
      title: "Экологичный биополимер",
      desc: "Используем долговечные светодиодные компоненты с мягким спектром и проверенные материалы для FDM-печати:\n• PLA-пластик (полилактид) — биоразлагаемый полимер из возобновляемого растительного сырья (кукурузы или сахарного тростника), обеспечивающий точность и эстетику формы.\n• PETG — модифицированный полиэтилентерефталат с повышенной прочностью, влаго- и термостойкостью для деталей, требующих особой износостойкости.",
    },
    {
      num: "03",
      title: "Локальное производство",
      desc: "Каждое изделие печатается индивидуально по технологии FDM, бережно вручную обрабатывается и отправляется напрямую из мастерской в Минске.",
    },
  ]

  const processSteps = [
    { step: "01", title: "Выбор формы", desc: "Подберите силуэт и температуру света в каталоге" },
    { step: "02", title: "Печать и сборка", desc: "Изготавливаем изделие с контролем каждого слоя" },
    { step: "03", title: "Тестирование", desc: "Проверяем электрику, качество диффузора и пакуем" },
    { step: "04", title: "Доставка", desc: "Быстро отправляем заказ по Беларуси и в Россию" },
  ]

  return (
    <>
      <style>{`
        @keyframes heroFadeIn {
          from {
            opacity: 0;
            transform: translateY(16px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        @keyframes heroScaleIn {
          from {
            opacity: 0;
            transform: scale(0.98);
          }
          to {
            opacity: 1;
            transform: scale(1);
          }
        }
      `}</style>

      <StructuredData type="WebSite" data={websiteData} />
      <StructuredData type="Organization" data={organizationData} />

      <div className="min-h-screen bg-[#FAF7F2] text-[#2C2416] selection:bg-[#C17B5C]/20 selection:text-[#2C2416]">
        {/* Hero Section */}
        <section className="relative min-h-[88vh] flex items-center pt-20 pb-16 px-6 sm:px-10 lg:px-16 border-b border-[#E8DCC8]/60">
          <div className="container mx-auto max-w-7xl">
            <div className="grid lg:grid-cols-12 gap-12 lg:gap-8 items-center">
              <div className="lg:col-span-7 pr-0 lg:pr-8">
                <span
                  style={{ animation: "heroFadeIn 0.7s cubic-bezier(0.16, 1, 0.3, 1) 0.1s both" }}
                  className="inline-block text-sm uppercase tracking-[0.25em] text-[#C17B5C] font-semibold mb-6"
                >
                  3D-Печатное освещение
                </span>

                <h1
                  style={{ animation: "heroFadeIn 0.7s cubic-bezier(0.16, 1, 0.3, 1) 0.2s both" }}
                  className="text-5xl sm:text-6xl lg:text-7xl font-light tracking-tight leading-[1.08] mb-8 font-serif"
                >
                  Свет как форма <br />
                  <span className="font-normal text-[#C17B5C]">современного уюта</span>
                </h1>

                <p
                  style={{ animation: "heroFadeIn 0.7s cubic-bezier(0.16, 1, 0.3, 1) 0.3s both" }}
                  className="text-lg sm:text-xl text-[#6B5D4F] leading-relaxed max-w-xl mb-10 font-sans font-normal"
                >
                  Коллекция лаконичных светильников, созданных методом аддитивного производства.
                  Чистая геометрия, теплый рассеянный свет и внимание к деталям.
                </p>

                <div
                  style={{ animation: "heroFadeIn 0.7s cubic-bezier(0.16, 1, 0.3, 1) 0.4s both" }}
                  className="flex flex-wrap items-center gap-6"
                >
                  <Link
                    href={catalogHref}
                    className="inline-flex items-center gap-3 px-9 py-4 bg-[#2C2416] text-[#FAF7F2] hover:bg-[#C17B5C] transition-colors duration-300 text-base tracking-wide rounded-full font-sans"
                  >
                    <span>В каталог</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>

                  <Link
                    href={contactHref}
                    className="inline-flex items-center text-base font-medium text-[#2C2416] hover:text-[#C17B5C] transition-colors border-b border-[#2C2416]/30 pb-0.5 tracking-wide"
                  >
                    Оформить заказ
                  </Link>
                </div>
              </div>

              <div
                style={{ animation: "heroScaleIn 0.9s cubic-bezier(0.16, 1, 0.3, 1) both" }}
                className="lg:col-span-5"
              >
                <div className="relative aspect-[4/5] overflow-hidden rounded-2xl bg-[#E8DCC8]/30">
                  <img
                    src={heroImage}
                    alt="Светильник 3d fabriq"
                    className="w-full h-full object-cover grayscale-[15%] hover:grayscale-0 transition-all duration-700"
                  />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Brand Values */}
        <section className="py-20 sm:py-28 px-6 sm:px-10 lg:px-16 bg-[#F4EFEA] border-b border-[#E8DCC8]/60">
          <div className="container mx-auto max-w-7xl">
            <div className="max-w-xl mb-14 sm:mb-16">
              <span className="text-sm uppercase tracking-[0.2em] text-[#8C7E72] block mb-2 font-mono">
                Подход
              </span>
              <h2 className="text-3xl sm:text-4xl lg:text-5xl font-light font-serif leading-tight">
                Технологичность и лаконичная эстетика
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-10 sm:gap-10">
              {values.map((val, idx) => (
                <div key={idx} className="relative pt-6 border-t border-[#2C2416]/15">
                  <span className="text-sm font-mono text-[#C17B5C] block mb-4">{val.num}</span>
                  <h3 className="text-2xl font-medium mb-3 font-serif">{val.title}</h3>
                  <p className="text-sm sm:text-base text-[#6B5D4F] leading-relaxed font-sans whitespace-pre-line">
                    {val.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Process Steps */}
        <section className="py-20 sm:py-24 px-6 sm:px-10 lg:px-16 border-b border-[#E8DCC8]/60">
          <div className="container mx-auto max-w-7xl">
            <div className="text-center max-w-lg mx-auto mb-14">
              <span className="text-sm uppercase tracking-[0.2em] text-[#8C7E72] block mb-2 font-mono">
                Процесс
              </span>
              <h2 className="text-3xl sm:text-4xl font-light font-serif">
                Как мы создаем и отправляем заказ
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
              {processSteps.map((step, idx) => (
                <div key={idx} className="relative">
                  <span className="text-4xl font-light text-[#E8DCC8] block mb-3 font-serif">
                    {step.step}
                  </span>
                  <h4 className="text-lg font-medium mb-2 font-serif text-[#2C2416]">{step.title}</h4>
                  <p className="text-sm sm:text-base text-[#6B5D4F] leading-relaxed">{step.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Popular Products */}
        <section className="py-20 sm:py-28 px-6 sm:px-10 lg:px-16 border-b border-[#E8DCC8]/60">
          <div className="container mx-auto max-w-7xl">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-12 gap-4">
              <div>
                <span className="text-sm uppercase tracking-[0.2em] text-[#8C7E72] block mb-2 font-mono">
                  Избранное
                </span>
                <h2 className="text-3xl sm:text-4xl lg:text-5xl font-light font-serif">
                  Популярные модели
                </h2>
              </div>
              <Link
                href={catalogHref}
                className="inline-flex items-center gap-1.5 text-sm uppercase tracking-wider text-[#6B5D4F] hover:text-[#C17B5C] transition-colors"
              >
                Весь каталог <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
              {products.length > 0 ? (
                products.map((item) => (
                  <Link key={item.id} href={`${catalogHref}/${item.id}`} className="group block">
                    <div className="aspect-[4/5] overflow-hidden rounded-xl bg-[#E8DCC8]/30 mb-3 relative">
                      <img
                        src={item.images[0] || "/placeholder.jpg"}
                        alt={item.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 ease-out"
                      />
                    </div>
                    <div className="flex items-baseline justify-between gap-2">
                      <h3 className="font-serif text-lg font-medium text-[#2C2416] group-hover:text-[#C17B5C] transition-colors truncate">
                        {item.name}
                      </h3>
                      <span className="text-sm font-medium text-[#2C2416] whitespace-nowrap">
                        {item.price.toLocaleString("ru-RU")} BYN
                      </span>
                    </div>
                  </Link>
                ))
              ) : (
                <div className="col-span-full text-center py-16 text-[#8C7E72] text-base">
                  Товары скоро появятся в каталоге.
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Оплата, доставка и полные реквизиты организации (обязательный блок для эквайринга МТБанка) */}
        <section className="py-16 sm:py-24 px-6 sm:px-10 lg:px-16 bg-[#F4EFEA] border-b border-[#E8DCC8]/60">
          <div className="container mx-auto max-w-7xl space-y-10">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* Левая часть: способы оплаты и логотипы */}
              <div className="lg:col-span-6 space-y-4">
                <span className="text-xs uppercase tracking-[0.2em] text-[#8C7E72] block font-mono">
                  Оплата и гарантии
                </span>
                <h2 className="text-2xl sm:text-3xl font-light font-serif text-[#2C2416]">
                  Безопасная оплата и доставка по Беларуси и в Россию
                </h2>
                <p className="text-sm text-[#6B5D4F] leading-relaxed">
                  Оплата банковскими картами Visa, Mastercard, БЕЛКАРТ, МИР через защищённый
                  сервис <strong className="text-[#2C2416]">bePaid</strong> (банк-эквайер{" "}
                  <strong className="text-[#2C2416]">ЗАО «МТБанк»</strong>), через систему «Расчёт»
                  (ЕРИП), а также при получении. Все цены на сайте указаны в белорусских рублях
                  (BYN).
                </p>

                <PaymentLogos />

                <div className="flex flex-wrap gap-3 pt-2 text-xs">
                  <Link
                    href={paymentHref}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#2C2416] text-[#FAF7F2] hover:bg-[#C17B5C] transition-colors"
                  >
                    <CreditCard className="w-3.5 h-3.5" />
                    <span>Правила оплаты, возврата и образец чека</span>
                  </Link>
                  <Link
                    href={trackHref}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-[#E8DCC8] bg-white hover:border-[#2C2416] transition-colors"
                  >
                    <Truck className="w-3.5 h-3.5 text-[#C17B5C]" />
                    <span>Отследить заказ</span>
                  </Link>
                </div>
              </div>

              {/* Правая часть: полная информация об организации */}
              <div className="lg:col-span-6 bg-white/80 border border-[#E8DCC8] rounded-2xl p-6 space-y-3 text-xs sm:text-sm text-[#6B5D4F]">
                <div className="flex items-center gap-2 text-[#2C2416] font-medium border-b border-[#E8DCC8]/70 pb-3">
                  <FileCheck2 className="w-4 h-4 text-[#C17B5C]" />
                  <span>Реквизиты и сведения об организации</span>
                </div>
                <p>
                  <strong className="text-[#2C2416]">Интернет-магазин:</strong> {LEGAL_INFO.storeName}
                </p>
                <p>
                  <strong className="text-[#2C2416]">Организация:</strong> {LEGAL_INFO.operatorName}
                </p>
                <p>
                  <strong className="text-[#2C2416]">УНП и госрегистрация:</strong> УНП{" "}
                  {LEGAL_INFO.unp}. {LEGAL_INFO.registrationInfo}
                </p>
                <p>
                  <strong className="text-[#2C2416]">Торговый реестр РБ:</strong>{" "}
                  {LEGAL_INFO.tradeRegistryInfo}. {LEGAL_INFO.licenseInfo}.
                </p>
                <p>
                  <strong className="text-[#2C2416]">Юридический адрес:</strong>{" "}
                  {LEGAL_INFO.legalAddress}
                </p>
                <p>
                  <strong className="text-[#2C2416]">Почтовый адрес:</strong>{" "}
                  {LEGAL_INFO.postalAddress}
                </p>
                <p>
                  <strong className="text-[#2C2416]">Режим работы:</strong> {LEGAL_INFO.workHours}. {LEGAL_INFO.orderSchedule} ·{" "}
                  <strong className="text-[#2C2416]">Тел.:</strong> {LEGAL_INFO.phone} ·{" "}
                  <strong className="text-[#2C2416]">E-mail:</strong> {LEGAL_INFO.email}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Minimalist CTA */}
        <section className="py-24 sm:py-28 px-6 sm:px-10 lg:px-16 bg-[#C17B5C] text-[#FAF7F2]">
          <div className="container mx-auto max-w-4xl text-center">
            <h2 className="text-4xl sm:text-6xl font-light font-serif leading-tight mb-6">
              Создайте мягкую атмосферу <br />
              <span className="italic text-[#E8DCC8]">в вашем доме</span>
            </h2>
            <p className="text-base sm:text-lg text-[#FAF7F2]/85 max-w-md mx-auto mb-10 leading-relaxed font-sans">
              Каждый светильник изготавливается под заказ с вниманием к чистоте линий и балансу света.
            </p>
            <Link
              href={catalogHref}
              className="inline-flex items-center gap-3 px-9 py-4 bg-[#FAF7F2] text-[#2C2416] hover:bg-[#2C2416] hover:text-[#FAF7F2] transition-colors duration-300 text-base tracking-wide rounded-full font-sans"
            >
              <span>Перейти в каталог</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </section>
      </div>
    </>
  )
}
