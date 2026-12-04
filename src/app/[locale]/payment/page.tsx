import Link from "next/link"
import { ArrowLeft, CheckCircle2, CreditCard, PackageCheck, Receipt, RotateCcw, ShieldCheck, Truck } from "lucide-react"
import PaymentLogos from "@/components/payment-logos"
import { LEGAL_INFO } from "@/lib/legal"

export const metadata = {
  title: `Оплата, доставка, возврат и образец чека | ${LEGAL_INFO.brandName}`,
  description:
    "Способы и безопасность оплаты банковскими картами (МТБанк, bePaid, ЕРИП), порядок заказа, доставки, контроля получения и возврата товара.",
}

export default function PaymentInfoPage({
  params = {},
}: {
  params?: { locale?: string }
}) {
  const safeLocale = params.locale?.replace(/[^a-zA-Z-]/g, "") || ""
  const homeHref = safeLocale ? `/${safeLocale}` : "/"
  const catalogHref = safeLocale ? `/${safeLocale}/catalog` : "/catalog"
  const contactHref = safeLocale ? `/${safeLocale}/contact` : "/contact"
  const trackHref = safeLocale ? `/${safeLocale}/track` : "/track"
  const offerHref = safeLocale ? `/${safeLocale}/offer` : "/offer"

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#2C2416] selection:bg-[#C17B5C]/20">
      <div className="pt-6 sm:pt-8 pb-4 px-4 sm:px-8 lg:px-16 max-w-5xl mx-auto border-b border-[#E8DCC8]/60 flex flex-wrap items-center justify-between gap-3">
        <nav className="flex items-center gap-2 text-[11px] sm:text-xs uppercase tracking-wider text-[#8C7E72] font-mono">
          <Link href={homeHref} className="hover:text-[#C17B5C] transition-colors inline-flex items-center gap-1">
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Главная</span>
          </Link>
          <span>/</span>
          <span className="text-[#2C2416] font-medium">Оплата, доставка и возврат</span>
        </nav>

        <Link href={offerHref} className="text-xs font-mono underline text-[#6B5D4F] hover:text-[#C17B5C]">
          Публичная оферта →
        </Link>
      </div>

      <main className="container mx-auto max-w-5xl px-4 sm:px-8 lg:px-16 py-10 sm:py-16 space-y-12 text-sm sm:text-base text-[#6B5D4F] leading-relaxed">
        {/* Заголовок */}
        <div className="space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#E8DCC8]/40 border border-[#E8DCC8] text-[#C17B5C] text-xs font-mono">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>ЗАО «МТБанк» • WebPay • ЕРИП</span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-light font-serif text-[#2C2416] leading-tight">
            Оплата, доставка, возврат и порядок получения заказа
          </h1>
          <PaymentLogos />
        </div>

        {/* 1. Возможные способы оплаты */}
        <section id="methods" className="space-y-4 border-b border-[#E8DCC8]/60 pb-10">
          <div className="flex items-center gap-2.5 text-[#2C2416]">
            <CreditCard className="w-5 h-5 text-[#C17B5C]" />
            <h2 className="text-2xl font-serif font-normal">1. Возможные способы оплаты</h2>
          </div>

          <p>
            Все расчёты на территории Республики Беларусь осуществляются{" "}
            <strong className="text-[#2C2416]">только в белорусских рублях (BYN)</strong>.
          </p>

          <div className="grid sm:grid-cols-3 gap-4 text-xs sm:text-sm">
            <div className="p-5 bg-white/75 border border-[#E8DCC8] rounded-2xl space-y-2">
              <h3 className="font-serif text-base font-medium text-[#2C2416]">
                Банковской картой онлайн
              </h3>
              <p>
                Оплата картами Visa, Visa Electron, MasterCard, Maestro, БЕЛКАРТ и МИР через
                защищённую платёжную систему <strong className="text-[#2C2416]">WebPay</strong>{" "}
                (банк-эквайер — <strong className="text-[#2C2416]">ЗАО «МТБанк»</strong>).
              </p>
            </div>

            <div className="p-5 bg-white/75 border border-[#E8DCC8] rounded-2xl space-y-2">
              <h3 className="font-serif text-base font-medium text-[#2C2416]">
                Система «Расчёт» (ЕРИП)
              </h3>
              <p>
                Оплата через интернет-банкинг, мобильный банкинг, инфокиоски, банкоматы или кассы
                банков по номеру заказа / коду услуги ЕРИП.
              </p>
            </div>

            <div className="p-5 bg-white/75 border border-[#E8DCC8] rounded-2xl space-y-2">
              <h3 className="font-serif text-base font-medium text-[#2C2416]">
                При получении заказа
              </h3>
              <p>
                Наличными белорусскими рублями либо банковской картой при самовывозе из шоурума
                «Model Production» (г. Минск, ул. Шорная, 20), курьеру или в отделении почты.
              </p>
            </div>
          </div>
        </section>

        {/* 2. Правила оплаты и безопасность платежей */}
        <section id="security" className="space-y-4 border-b border-[#E8DCC8]/60 pb-10">
          <div className="flex items-center gap-2.5 text-[#2C2416]">
            <ShieldCheck className="w-5 h-5 text-[#C17B5C]" />
            <h2 className="text-2xl font-serif font-normal">
              2. Правила оплаты и безопасность платежей
            </h2>
          </div>

          <div className="space-y-3 bg-white/65 border border-[#E8DCC8] rounded-2xl p-5 sm:p-6 text-sm">
            <p>
              <strong className="text-[#2C2416]">Оплата банковской картой через bePaid (ЗАО «МТБанк»):</strong>{" "}
              после подтверждения заказа вы переходите на специальную защищённую платежную страницу
              процессинговой системы <strong className="text-[#2C2416]">WebPay</strong>. На
              платежной странице указывается номер заказа и сумма платежа в BYN. Для оплаты
              необходимо ввести реквизиты карты и подтвердить платёж нажатием кнопки «Оплатить».
            </p>
            <p>
              Если ваша карта поддерживает технологию{" "}
              <strong className="text-[#2C2416]">
                3-D Secure (Visa Secure, Mastercard Identity Check, БЕЛКАРТ-ИнтернетПароль, Mir Accept)
              </strong>
              , системой будет предложено пройти стандартную одноминутную процедуру подтверждения
              владельца карты на странице банка, выпустившего карту.
            </p>
            <p>
              <strong className="text-[#2C2416]">Безопасность платежей:</strong> платежная страница
              bePaid отвечает всем требованиям безопасности передачи данных (
              <strong className="text-[#2C2416]">PCI DSS Level 1</strong>). Все конфиденциальные
              данные хранятся в зашифрованном виде и передаются по защищённому протоколу{" "}
              <strong className="text-[#2C2416]">SSL/TLS</strong>. Сайт{" "}
              <strong className="text-[#2C2416]">{LEGAL_INFO.brandName}</strong> не получает и не
              хранит данные вашей банковской карты. После проведения платежа на ваш электронный
              адрес направляется подтверждение оплаты (карт-чек) — просим сохранять его.
            </p>
            <p>
              <strong className="text-[#2C2416]">Оплата через систему «Расчёт» (ЕРИП):</strong>{" "}
              выберите в интернет-банке раздел <em>Система «Расчёт» (ЕРИП) → Интернет-магазины/сервисы → буква или код услуги</em>, введите номер заказа и сверьте сумму к оплате.
            </p>
          </div>
        </section>

        {/* 3. Порядок оформления, контроля получения заказа и образец чека */}
        <section id="order-flow" className="space-y-6 border-b border-[#E8DCC8]/60 pb-10">
          <div className="flex items-center gap-2.5 text-[#2C2416]">
            <PackageCheck className="w-5 h-5 text-[#C17B5C]" />
            <h2 className="text-2xl font-serif font-normal">
              3. Процедура заказа, контроль получения и образец чека
            </h2>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            <div className="space-y-3 bg-white/65 border border-[#E8DCC8] rounded-2xl p-5 sm:p-6 text-sm">
              <h3 className="font-serif text-lg font-medium text-[#2C2416]">
                Порядок оформления заказа
              </h3>
              <ol className="list-decimal pl-5 space-y-1.5">
                <li>Выберите изделие в <Link href={catalogHref} className="underline text-[#2C2416]">каталоге</Link> или перейдите на <Link href={contactHref} className="underline text-[#2C2416]">страницу заказа</Link>.</li>
                <li>Укажите количество, цвет/оттенок, контактные данные и удобный способ доставки.</li>
                <li>После отправки заявки заказ получает уникальный номер и код отслеживания (<span className="font-mono">3DF-...</span>).</li>
                <li>Менеджер подтверждает наличие/сроки 3D-печати и направляет счёт или ссылку на оплату.</li>
              </ol>

              <h3 className="font-serif text-lg font-medium text-[#2C2416] pt-3">
                Контроль получения и приёмки товара
              </h3>
              <ul className="list-disc pl-5 space-y-1.5">
                <li>Статус изготовления и отправки доступен 24/7 на странице <Link href={trackHref} className="underline text-[#2C2416]">отслеживания заказа</Link>.</li>
                <li>При получении в шоуруме, у курьера или в отделении ПВЗ покупатель вправе вскрыть упаковку и проверить комплектность, целостность изделия и соответствие цвету/размерам до подписания документа о получении.</li>
                <li>Вместе с заказом покупателю передаётся документ, подтверждающий факт оплаты (чек), а при онлайн-оплате также направляется электронный карт-чек.</li>
              </ul>
            </div>

            {/* Образец чека (обязательное требование МТБанка) */}
            <div className="bg-white border-2 border-dashed border-[#E8DCC8] rounded-2xl p-5 sm:p-6 space-y-3 font-mono text-xs text-[#2C2416]">
              <div className="flex items-center justify-between border-b border-[#E8DCC8] pb-3">
                <span className="inline-flex items-center gap-1.5 font-semibold uppercase tracking-wider text-[#C17B5C]">
                  <Receipt className="w-4 h-4" />
                  Образец документа об оплате
                </span>
                <span className="text-[10px] text-[#8C7E72]">КАРТ-ЧЕК / ЧЕК</span>
              </div>

              <div className="space-y-1 text-[11px] leading-relaxed">
                <p className="font-bold">{LEGAL_INFO.operatorName}</p>
                <p>УНП: {LEGAL_INFO.unp}</p>
                <p>{LEGAL_INFO.storeName} ({LEGAL_INFO.siteUrl})</p>
                <p>{LEGAL_INFO.address}</p>
              </div>

              <div className="border-t border-b border-dashed border-[#E8DCC8] py-2.5 space-y-1 text-[11px]">
                <div className="flex justify-between">
                  <span>Чек № / Заказ:</span>
                  <span>000142 / #15 (3DF-7K9M2P4X)</span>
                </div>
                <div className="flex justify-between">
                  <span>Дата и время:</span>
                  <span>01.12.2026 14:35:12</span>
                </div>
                <div className="flex justify-between pt-1 font-semibold">
                  <span>Настольная лампа «Баскет Лонг» × 1 шт.</span>
                  <span>120.00 BYN</span>
                </div>
              </div>

              <div className="flex justify-between text-sm font-bold pt-1">
                <span>ИТОГО ОПЛАЧЕНО:</span>
                <span>120.00 BYN</span>
              </div>

              <div className="text-[10px] text-[#6B5D4F] space-y-0.5 pt-1">
                <p>Способ оплаты: Карта онлайн (bePaid / ЗАО «МТБанк»)</p>
                <p>Код авторизации: 849210 · Статус: ОПЛАЧЕНО</p>
                <p className="inline-flex items-center gap-1 text-emerald-700 font-semibold pt-1">
                  <CheckCircle2 className="w-3 h-3" /> Документ подтверждает покупку товара
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* 4. Правила доставки */}
        <section id="delivery" className="space-y-4 border-b border-[#E8DCC8]/60 pb-10">
          <div className="flex items-center gap-2.5 text-[#2C2416]">
            <Truck className="w-5 h-5 text-[#C17B5C]" />
            <h2 className="text-2xl font-serif font-normal">4. Правила доставки товара</h2>
          </div>

          <ul className="space-y-2.5 text-sm bg-white/65 border border-[#E8DCC8] rounded-2xl p-5 sm:p-6">
            <li>
              <strong className="text-[#2C2416]">1. Самовывоз (г. Минск):</strong> шоурум «Model Production» (ул. Шорная, 20). Стоимость — <strong className="text-[#2C2416]">бесплатно</strong>. Время: Вт–Вс с 10:00 до 20:00 (Пн — выходной).
            </li>
            <li>
              <strong className="text-[#2C2416]">2. Курьерская доставка по г. Минску:</strong> фиксированная стоимость — <strong className="text-[#2C2416]">10 BYN</strong>. Срок — 1–2 дня с момента готовности изделия.
            </li>
            <li>
              <strong className="text-[#2C2416]">3. Доставка по Беларуси (Европочта / Белпочта):</strong> до отделения (ПВЗ) или до двери курьером почты. Стоимость по тарифам почтовых служб за счёт покупателя; <strong className="text-[#2C2416]">бесплатно при сумме заказа от 200 BYN</strong>. Срок: 2–4 рабочих дня.
            </li>
            <li>
              <strong className="text-[#2C2416]">4. Доставка в Россию (СДЭК):</strong> до склада СДЭК или до двери, по тарифам компании СДЭК за счёт покупателя (онлайн-расчёт доступен при оформлении заказа).
            </li>
          </ul>
        </section>

        {/* 5. Правила возврата товара и денежных средств */}
        <section id="refund" className="space-y-4 pb-6">
          <div className="flex items-center gap-2.5 text-[#2C2416]">
            <RotateCcw className="w-5 h-5 text-[#C17B5C]" />
            <h2 className="text-2xl font-serif font-normal">
              5. Правила возврата товара и денежных средств
            </h2>
          </div>

          <div className="space-y-3 bg-white/65 border border-[#E8DCC8] rounded-2xl p-5 sm:p-6 text-sm">
            <p>
              <strong className="text-[#2C2416]">Возврат денежных средств при оплате картой:</strong>{" "}
              при аннулировании заказа до отправки либо при возврате товара в установленных законом
              случаях возврат денежных средств осуществляется{" "}
              <strong className="text-[#2C2416]">
                на ту же банковскую карточку, с которой ранее была произведена оплата
              </strong>
              . Срок поступления денежных средств на карту —{" "}
              <strong className="text-[#2C2416]">от 1 до 30 календарных дней</strong> с момента
              осуществления возврата Продавцом (зависит от банка-эмитента).
            </p>
            <p>
              <strong className="text-[#2C2416]">Товар надлежащего качества:</strong> согласно
              ст. 28 Закона Республики Беларусь «О защите прав потребителей» покупатель вправе
              вернуть или обменять непродовольственный товар надлежащего качества в течение{" "}
              <strong className="text-[#2C2416]">14 календарных дней</strong>, если товар не был в
              употреблении, сохранены его потребительские свойства, оригинальная упаковка и
              имеется документ, подтверждающий факт оплаты (чек).{" "}
              <em>
                Исключение: изделия, изготовленные по индивидуальному заказу с
                индивидуально-определёнными свойствами (по эскизу, нестандартным размерам или
                персональному цвету), возврату не подлежат, если они надлежащего качества.
              </em>
            </p>
            <p>
              <strong className="text-[#2C2416]">Товар ненадлежащего качества:</strong> при
              выявлении производственного дефекта или повреждения свяжитесь с нами по телефону{" "}
              <a href={LEGAL_INFO.phoneHref} className="underline text-[#2C2416]">{LEGAL_INFO.phone}</a>{" "}
              или почте <a href={`mailto:${LEGAL_INFO.email}`} className="underline text-[#2C2416]">{LEGAL_INFO.email}</a>.{" "}
              Мы организуем безвозмездное устранение недостатков, замену изделия либо полный возврат
              уплаченных денежных средств в сроки, установленные законодательством РБ (не позднее
              7 дней, а при необходимости экспертизы — 14 дней).
            </p>
            <p>
              <strong className="text-[#2C2416]">Приём возвратов:</strong> {LEGAL_INFO.address} ({LEGAL_INFO.workHours}).
            </p>
          </div>
        </section>
      </main>
    </div>
  )
}
