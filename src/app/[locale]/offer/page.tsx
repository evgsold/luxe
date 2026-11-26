import Link from "next/link"
import { ArrowLeft, FileText } from "lucide-react"
import { LEGAL_INFO } from "@/lib/legal"

export const metadata = {
  title: `Публичная оферта и условия заказа | ${LEGAL_INFO.brandName}`,
  description:
    "Условия оформления заказа, изготовления, доставки, оплаты и возврата изделий в соответствии с законодательством Республики Беларусь.",
}

export default function OfferPage({
  params = {},
}: {
  params?: { locale?: string }
}) {
  const safeLocale = params.locale?.replace(/[^a-zA-Z-]/g, "") || ""
  const homeHref = safeLocale ? `/${safeLocale}` : "/"
  const privacyHref = safeLocale ? `/${safeLocale}/privacy` : "/privacy"
  const contactHref = safeLocale ? `/${safeLocale}/contact` : "/contact"

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#2C2416] selection:bg-[#C17B5C]/20">
      <div className="pt-6 sm:pt-8 pb-4 px-4 sm:px-8 lg:px-16 max-w-4xl mx-auto border-b border-[#E8DCC8]/60">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <nav className="flex items-center gap-2 text-[11px] sm:text-xs uppercase tracking-wider text-[#8C7E72] font-mono">
            <Link
              href={homeHref}
              className="hover:text-[#C17B5C] transition-colors py-1 inline-flex items-center gap-1"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Главная</span>
            </Link>
            <span>/</span>
            <span className="text-[#2C2416] font-medium">Публичная оферта</span>
          </nav>

          <Link
            href={privacyHref}
            className="text-xs font-mono underline text-[#6B5D4F] hover:text-[#C17B5C]"
          >
            Политика обработки ПД →
          </Link>
        </div>
      </div>

      <main className="container mx-auto max-w-4xl px-4 sm:px-8 lg:px-16 py-10 sm:py-16 space-y-10 text-sm sm:text-base text-[#6B5D4F] leading-relaxed">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#E8DCC8]/40 border border-[#E8DCC8] text-[#C17B5C] text-xs font-mono mb-4">
            <FileText className="w-3.5 h-3.5" />
            <span>Республика Беларусь • Условия договора</span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-light font-serif text-[#2C2416] leading-tight">
            Публичная оферта и условия заказа
          </h1>
        </div>

        <section className="space-y-3 border-b border-[#E8DCC8]/60 pb-8">
          <h2 className="text-xl font-serif text-[#2C2416]">1. Сведения о Продавце (Изготовителе)</h2>
          <div className="bg-white/65 border border-[#E8DCC8] rounded-2xl p-5 space-y-1.5 text-sm text-[#2C2416]">
            <p><b>Наименование:</b> {LEGAL_INFO.operatorName} (мастерская {LEGAL_INFO.brandName})</p>
            <p><b>УНП:</b> {LEGAL_INFO.unp}</p>
            <p><b>Регистрация / Торговый реестр РБ:</b> {LEGAL_INFO.tradeRegistryInfo}</p>
            <p><b>Адрес и пункт самовывоза:</b> {LEGAL_INFO.address}</p>
            <p><b>Режим работы:</b> {LEGAL_INFO.workHours}</p>
            <p><b>Телефон:</b> {LEGAL_INFO.phone} · <b>Email:</b> {LEGAL_INFO.email}</p>
          </div>
        </section>

        <section className="space-y-3 border-b border-[#E8DCC8]/60 pb-8">
          <h2 className="text-xl font-serif text-[#2C2416]">2. Предмет и оформление заказа</h2>
          <p>
            Настоящий документ является публичной офертой в соответствии со статьёй 407 Гражданского
            кодекса Республики Беларусь. Оформление заявки на сайте является предложением
            Покупателя заключить договор купли-продажи либо подряда (при индивидуальной 3D-печати).
          </p>
          <p>
            Договор считается заключённым с момента подтверждения заказа Продавцом (согласования
            цвета, комплектации, сроков и условий доставки по телефону или в мессенджере).
          </p>
        </section>

        <section className="space-y-3 border-b border-[#E8DCC8]/60 pb-8">
          <h2 className="text-xl font-serif text-[#2C2416]">3. Цена и порядок расчётов</h2>
          <p>
            Базовые цены всех изделий и услуг доставки указываются в{" "}
            <strong className="text-[#2C2416]">белорусских рублях (BYN)</strong>. Пересчёт
            стоимости в иные валюты (USD, EUR, RUB, PLN, CNY) на сайте носит исключительно
            справочно-информационный характер. Расчёты на территории Республики Беларусь
            осуществляются в белорусских рублях в порядке, установленном законодательством РБ.
          </p>
        </section>

        <section className="space-y-3 border-b border-[#E8DCC8]/60 pb-8">
          <h2 className="text-xl font-serif text-[#2C2416]">4. Доставка и получение</h2>
          <ul className="list-disc pl-5 space-y-1.5 text-sm">
            <li><b>Самовывоз (г. Минск):</b> шоурум «Model Production» (ул. Шорная, 20), бесплатно, Вт–Вс 10:00–20:00.</li>
            <li><b>Курьер по г. Минску:</b> 10 BYN, 1–2 дня с момента готовности.</li>
            <li><b>По Беларуси (Европочта / Белпочта):</b> 2–4 рабочих дня; по тарифам почтовых служб, а при заказе от 200 BYN — бесплатно.</li>
            <li><b>В Россию (СДЭК):</b> по тарифам СДЭК за счёт покупателя.</li>
          </ul>
        </section>

        <section className="space-y-3 pb-4">
          <h2 className="text-xl font-serif text-[#2C2416]">5. Качество, обмен и возврат</h2>
          <p>
            Права потребителя, сроки устранения недостатков, обмен и возврат товара надлежащего и
            ненадлежащего качества регулируются Законом Республики Беларусь от 09.01.2002 № 90-З «О
            защите прав потребителей» и Правилами продажи товаров при осуществлении дистанционной
            торговли (Постановление Совета Министров РБ от 15.01.2009 № 31).
          </p>
          <p>
            Потребитель не вправе отказаться от товара надлежащего качества, имеющего
            индивидуально-определённые свойства, если такой товар изготовлен по индивидуальному
            заказу (персональному эскизу, размерам или цвету) и может быть использован исключительно
            приобретающим его потребителем (п. 4 ст. 28 Закона № 90-З, ст. 676 ГК РБ).
          </p>
          <div className="pt-4">
            <Link
              href={contactHref}
              className="inline-flex items-center px-6 py-3 rounded-full bg-[#2C2416] text-[#FAF7F2] hover:bg-[#C17B5C] text-xs uppercase tracking-wider transition-colors"
            >
              Перейти к оформлению заказа
            </Link>
          </div>
        </section>
      </main>
    </div>
  )
}
