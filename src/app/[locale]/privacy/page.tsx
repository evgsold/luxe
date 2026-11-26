import Link from "next/link"
import { ArrowLeft, Mail, Phone, ShieldCheck } from "lucide-react"
import { LEGAL_INFO } from "@/lib/legal"

export const metadata = {
  title: `Политика обработки персональных данных | ${LEGAL_INFO.brandName}`,
  description:
    "Политика в отношении обработки персональных данных пользователей сайта в соответствии с Законом Республики Беларусь № 99-З.",
}

export default function PrivacyPage({
  params = {},
}: {
  params?: { locale?: string }
}) {
  const safeLocale = params.locale?.replace(/[^a-zA-Z-]/g, "") || ""
  const homeHref = safeLocale ? `/${safeLocale}` : "/"
  const contactHref = safeLocale ? `/${safeLocale}/contact` : "/contact"
  const offerHref = safeLocale ? `/${safeLocale}/offer` : "/offer"

  const sections = [
    { id: "s1", title: "1. Общие положения" },
    { id: "s2", title: "2. Основные термины" },
    { id: "s3", title: "3. Принципы и основания обработки" },
    { id: "s4", title: "4. Цели, объём и сроки хранения" },
    { id: "s5", title: "5. Передача третьим и уполномоченным лицам" },
    { id: "s6", title: "6. Трансграничная передача данных" },
    { id: "s7", title: "7. Файлы cookie и веб-аналитика" },
    { id: "s8", title: "8. Права субъектов и порядок обращений" },
    { id: "s9", title: "9. Меры защиты персональных данных" },
    { id: "s10", title: "10. Заключительные положения" },
  ]

  const processingPurposes = [
    {
      purpose:
        "Оформление, изготовление, доставка и отслеживание заказов (из каталога и по индивидуальному дизайну)",
      subjects: "Покупатели и заказчики",
      data: "Имя, номер телефона, способ и адрес доставки (при выборе доставки), желаемый цвет/размеры, комментарий к заказу, загруженные фото-референсы; дополнительно для индивидуальных заказов — адрес электронной почты, имя пользователя в Telegram; код отслеживания и факт дачи согласия.",
      basis:
        "Заключение и исполнение договора (абз. 15 ст. 6 Закона № 99-З), согласие субъекта персональных данных (ст. 5 Закона № 99-З).",
      term: "На период исполнения заказа и в течение сроков, установленных законодательством Республики Беларусь (в т.ч. о бухгалтерском учёте и защите прав потребителей), либо до отзыва согласия при отсутствии иных законных оснований.",
    },
    {
      purpose: "Обратная связь, консультации по подбору и расчёту стоимости 3D-печати",
      subjects: "Посетители сайта, обратившиеся через формы или мессенджеры",
      data: "Имя, номер телефона, адрес электронной почты, имя пользователя в Telegram, содержание обращения и приложенные изображения.",
      basis: "Согласие субъекта персональных данных (ст. 5 Закона № 99-З).",
      term: "1 год с момента завершения переписки или до отзыва согласия.",
    },
    {
      purpose: "Приём, модерация и публикация оценок и отзывов о товарах",
      subjects: "Пользователи, оставившие отзыв на странице товара",
      data: "Указанное имя (или псевдоним), оценка (от 1 до 5), текст отзыва, отметка о согласии.",
      basis: "Согласие субъекта персональных данных (ст. 5 Закона № 99-З).",
      term: "В течение периода размещения товара в каталоге либо до отзыва согласия / требования об удалении.",
    },
    {
      purpose:
        "Обеспечение работоспособности сайта, сохранение выбранной валюты и защита от спама/сетевых атак",
      subjects: "Посетители и пользователи сайта",
      data: "Технический cookie выбранной валюты (3df_currency), cookie согласия на cookie (3df_cookie_consent), IP-адрес (в оперативной памяти для ограничения частоты запросов и в журналах безопасности при административных/критических событиях).",
      basis:
        "Исполнение обязанностей Оператора по обеспечению защиты персональных данных и информационной безопасности ресурса (ст. 6, ст. 17 Закона № 99-З).",
      term: "Технические cookie — до 180 дней; счётчики ограничения запросов — до 15 минут; технические журналы безопасности — не более 1 года.",
    },
  ]

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#2C2416] selection:bg-[#C17B5C]/20 selection:text-[#2C2416]">
      <div className="pt-6 sm:pt-8 pb-4 px-4 sm:px-8 lg:px-16 max-w-7xl mx-auto border-b border-[#E8DCC8]/60">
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
            <span className="text-[#2C2416] font-medium">Политика обработки ПД</span>
          </nav>

          <Link
            href={offerHref}
            className="text-xs font-mono underline text-[#6B5D4F] hover:text-[#C17B5C]"
          >
            Публичная оферта →
          </Link>
        </div>
      </div>

      <div className="container mx-auto max-w-7xl px-4 sm:px-8 lg:px-16 py-10 sm:py-16">
        <div className="max-w-3xl mb-12 sm:mb-16">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#E8DCC8]/40 border border-[#E8DCC8] text-[#C17B5C] text-xs font-mono mb-4">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Закон РБ № 99-З • Защита персональных данных</span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-light font-serif text-[#2C2416] leading-tight mb-4">
            Политика в отношении обработки персональных данных
          </h1>
          <p className="text-xs sm:text-sm text-[#8C7E72] font-mono">
            Республика Беларусь • Действует до принятия новой редакции
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-start">
          <aside className="hidden lg:block lg:col-span-4 sticky top-8 space-y-4">
            <div className="p-6 bg-white/50 border border-[#E8DCC8] rounded-2xl">
              <span className="text-xs uppercase tracking-[0.15em] text-[#8C7E72] font-mono block mb-4">
                Содержание документа
              </span>
              <ul className="space-y-2 text-xs font-sans">
                {sections.map((item) => (
                  <li key={item.id}>
                    <a
                      href={`#${item.id}`}
                      className="text-[#6B5D4F] hover:text-[#C17B5C] transition-colors block py-0.5 leading-snug"
                    >
                      {item.title}
                    </a>
                  </li>
                ))}
              </ul>

              <div className="mt-6 pt-6 border-t border-[#E8DCC8]/60 space-y-2.5">
                <span className="text-[11px] text-[#8C7E72] block font-mono">
                  Контакты по вопросам ПД:
                </span>
                <a
                  href={`mailto:${LEGAL_INFO.email}`}
                  className="flex items-center gap-2 text-xs font-medium text-[#2C2416] hover:text-[#C17B5C] transition-colors"
                >
                  <Mail className="w-3.5 h-3.5 text-[#C17B5C]" />
                  <span>{LEGAL_INFO.email}</span>
                </a>
                <a
                  href={LEGAL_INFO.phoneHref}
                  className="flex items-center gap-2 text-xs font-medium text-[#2C2416] hover:text-[#C17B5C] transition-colors"
                >
                  <Phone className="w-3.5 h-3.5 text-[#C17B5C]" />
                  <span>{LEGAL_INFO.phone}</span>
                </a>
              </div>
            </div>
          </aside>

          <main className="lg:col-span-8 space-y-12 text-sm sm:text-base text-[#6B5D4F] leading-relaxed font-sans">
            <section id="s1" className="scroll-mt-8 space-y-4 border-b border-[#E8DCC8]/60 pb-10">
              <h2 className="text-xl sm:text-2xl font-serif font-normal text-[#2C2416]">
                1. Общие положения
              </h2>
              <p>
                <strong className="text-[#2C2416] font-medium">1.1.</strong> Настоящая Политика в
                отношении обработки персональных данных (далее — Политика) разработана во исполнение
                требований статьи 17 Закона Республики Беларусь от 7 мая 2021 г. № 99-З «О защите
                персональных данных» (с изменениями и дополнениями, в т.ч. в редакции Закона от 16
                марта 2026 г. № 134-З — далее Закон № 99-З), Закона Республики Беларусь от 10 ноября
                2008 г. № 455-З «Об информации, информатизации и защите информации», Указа
                Президента Республики Беларусь от 1 февраля 2010 г. № 60 и иных актов
                законодательства Республики Беларусь.
              </p>
              <p>
                <strong className="text-[#2C2416] font-medium">1.2.</strong> Оператором
                персональных данных является{" "}
                <strong className="text-[#2C2416] font-medium">
                  {LEGAL_INFO.operatorName}, УНП {LEGAL_INFO.unp}
                </strong>{" "}
                (мастерская <strong className="text-[#2C2416] font-medium">{LEGAL_INFO.brandName}</strong>,
                адрес: {LEGAL_INFO.address}; электронная почта:{" "}
                <span className="font-mono text-[#2C2416]">{LEGAL_INFO.email}</span>; тел.:{" "}
                <span className="font-mono text-[#2C2416]">{LEGAL_INFO.phone}</span>) (далее —
                Оператор).
              </p>
              <p>
                <strong className="text-[#2C2416] font-medium">1.3.</strong> Политика действует в
                отношении всех персональных данных, которые Оператор получает от посетителей и
                покупателей веб-сайта{" "}
                <span className="font-mono text-[#2C2416]">{LEGAL_INFO.siteUrl}</span> (далее —
                Сайт), в том числе при оформлении заказов, оставлении оценок и отзывов, а также при
                направлении обращений.
              </p>
            </section>

            <section id="s2" className="scroll-mt-8 space-y-4 border-b border-[#E8DCC8]/60 pb-10">
              <h2 className="text-xl sm:text-2xl font-serif font-normal text-[#2C2416]">
                2. Основные термины и определения
              </h2>
              <div className="space-y-3 text-sm">
                <p>
                  Термины («персональные данные», «субъект персональных данных», «обработка
                  персональных данных», «блокирование», «обезличивание», «предоставление»,
                  «распространение», «удаление», «уполномоченное лицо») используются в значениях,
                  определённых статьёй 1 Закона № 99-З.
                </p>
              </div>
            </section>

            <section id="s3" className="scroll-mt-8 space-y-3 border-b border-[#E8DCC8]/60 pb-10">
              <h2 className="text-xl sm:text-2xl font-serif font-normal text-[#2C2416] mb-3">
                3. Принципы и правовые основания обработки
              </h2>
              <p>
                <strong className="text-[#2C2416] font-medium">3.1.</strong> Обработка
                осуществляется на законной и справедливой основе с соблюдением принципа
                соразмерности объёма данных заявленным целям (ст. 4 Закона № 99-З).
              </p>
              <p>
                <strong className="text-[#2C2416] font-medium">3.2.</strong> Оператор не
                обрабатывает специальные персональные данные.
              </p>
              <p>
                <strong className="text-[#2C2416] font-medium">3.3.</strong> Правовыми основаниями
                являются: согласие субъекта персональных данных (ст. 5 Закона № 99-З), заключение и
                исполнение договора по инициативе субъекта, а также исполнение обязанностей,
                установленных законодательством Республики Беларусь (ст. 6 Закона № 99-З).
              </p>
            </section>

            <section id="s4" className="scroll-mt-8 space-y-5 border-b border-[#E8DCC8]/60 pb-10">
              <h2 className="text-xl sm:text-2xl font-serif font-normal text-[#2C2416]">
                4. Цели, перечень данных, основания и сроки хранения
              </h2>
              <div className="space-y-4">
                {processingPurposes.map((item, idx) => (
                  <div
                    key={idx}
                    className="bg-white/65 border border-[#E8DCC8] rounded-2xl p-5 sm:p-6 space-y-3 text-xs sm:text-sm"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5 pb-2.5 border-b border-[#E8DCC8]/40">
                      <span className="font-mono text-[#8C7E72] uppercase tracking-wider">
                        Цель обработки:
                      </span>
                      <span className="sm:col-span-2 text-[#2C2416] font-medium">
                        {item.purpose}
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5 pb-2.5 border-b border-[#E8DCC8]/40">
                      <span className="font-mono text-[#8C7E72] uppercase tracking-wider">
                        Категория субъектов:
                      </span>
                      <span className="sm:col-span-2 text-[#2C2416]">{item.subjects}</span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5 pb-2.5 border-b border-[#E8DCC8]/40">
                      <span className="font-mono text-[#8C7E72] uppercase tracking-wider">
                        Перечень данных:
                      </span>
                      <span className="sm:col-span-2 text-[#2C2416]">{item.data}</span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5 pb-2.5 border-b border-[#E8DCC8]/40">
                      <span className="font-mono text-[#8C7E72] uppercase tracking-wider">
                        Правовое основание:
                      </span>
                      <span className="sm:col-span-2 text-[#2C2416]">{item.basis}</span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
                      <span className="font-mono text-[#8C7E72] uppercase tracking-wider">
                        Срок хранения:
                      </span>
                      <span className="sm:col-span-2 text-[#2C2416]">{item.term}</span>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section id="s5" className="scroll-mt-8 space-y-3 border-b border-[#E8DCC8]/60 pb-10">
              <h2 className="text-xl sm:text-2xl font-serif font-normal text-[#2C2416] mb-3">
                5. Передача третьим и уполномоченным лицам
              </h2>
              <p>
                <strong className="text-[#2C2416] font-medium">5.1.</strong> Персональные данные
                передаются третьим лицам исключительно для исполнения заказа и в случаях,
                предусмотренных законом:
              </p>
              <ul className="list-disc pl-5 space-y-1.5 text-sm">
                <li>
                  службам доставки (РУП «Белпочта», ООО «Европочта», СДЭК, курьерской службе) —
                  имя, телефон и адрес/ПВЗ для вручения отправления;
                </li>
                <li>
                  уполномоченным лицам, обеспечивающим хостинг Сайта, работу базы данных и
                  файлового хранилища на основании договора поручения обработки (ст. 7 Закона № 99-З).
                </li>
              </ul>
              <p>
                <strong className="text-[#2C2416] font-medium">5.2.</strong> На странице
                отслеживания заказа отображаются только обезличенные сведения о статусе и составе
                заказа; номер телефона, электронная почта и домашний адрес не раскрываются.
              </p>
            </section>

            <section id="s6" className="scroll-mt-8 space-y-3 border-b border-[#E8DCC8]/60 pb-10">
              <h2 className="text-xl sm:text-2xl font-serif font-normal text-[#2C2416] mb-3">
                6. Трансграничная передача персональных данных
              </h2>
              <p>
                Трансграничная передача персональных данных осуществляется Оператором в соответствии
                со статьёй 9 Закона № 99-З и приказом НЦЗПД от 15.11.2021 № 14:
              </p>
              <ul className="list-disc pl-5 space-y-1.5 text-sm">
                <li>
                  при доставке в Российскую Федерацию (СДЭК) данные передаются в государство,
                  обеспечивающее надлежащий уровень защиты прав субъектов ПД, для исполнения заказа;
                </li>
                <li>
                  при использовании зарубежной облачной инфраструктуры в государствах, где не
                  обеспечивается надлежащий уровень защиты прав субъектов ПД, передача
                  осуществляется при наличии согласия субъекта после его информирования о возможных
                  рисках (отсутствии в иностранном государстве специального законодательства о
                  защите ПД и независимого надзорного органа, ограничении возможностей контроля).
                </li>
              </ul>
            </section>

            <section id="s7" className="scroll-mt-8 space-y-3 border-b border-[#E8DCC8]/60 pb-10">
              <h2 className="text-xl sm:text-2xl font-serif font-normal text-[#2C2416] mb-3">
                7. Использование файлов cookie и веб-аналитики
              </h2>
              <p>
                <strong className="text-[#2C2416] font-medium">7.1.</strong> Обязательные
                технические cookie (<span className="font-mono text-[#2C2416]">3df_currency</span>,{" "}
                <span className="font-mono text-[#2C2416]">3df_cookie_consent</span>, сессионные
                cookie администрирования) необходимы для работы Сайта и используются без отдельного
                согласия.
              </p>
              <p>
                <strong className="text-[#2C2416] font-medium">7.2.</strong> Аналитические cookie
                подключаются только при нажатии «Принять все» в баннере cookie. Пользователь может
                отклонить необязательные cookie либо удалить их в настройках браузера.
              </p>
            </section>

            <section id="s8" className="scroll-mt-8 space-y-4 border-b border-[#E8DCC8]/60 pb-10">
              <h2 className="text-xl sm:text-2xl font-serif font-normal text-[#2C2416]">
                8. Права субъектов персональных данных и порядок обращений
              </h2>
              <ul className="list-disc pl-5 space-y-2 text-sm">
                <li>
                  <strong className="text-[#2C2416] font-medium">Отзыв согласия (ст. 10)</strong> —
                  прекращение обработки и удаление в{" "}
                  <strong className="text-[#2C2416] font-medium">15-дневный срок</strong>.
                </li>
                <li>
                  <strong className="text-[#2C2416] font-medium">
                    Получение информации об обработке (ст. 11)
                  </strong>{" "}
                  — бесплатно в течение{" "}
                  <strong className="text-[#2C2416] font-medium">5 рабочих дней</strong>.
                </li>
                <li>
                  <strong className="text-[#2C2416] font-medium">
                    Внесение изменений (ст. 11)
                  </strong>{" "}
                  — в <strong className="text-[#2C2416] font-medium">15-дневный срок</strong>.
                </li>
                <li>
                  <strong className="text-[#2C2416] font-medium">
                    Сведения о передаче третьим лицам (ст. 12)
                  </strong>{" "}
                  — бесплатно 1 раз в год в течение{" "}
                  <strong className="text-[#2C2416] font-medium">15 дней</strong>.
                </li>
                <li>
                  <strong className="text-[#2C2416] font-medium">
                    Прекращение обработки / удаление (ст. 13)
                  </strong>{" "}
                  — в <strong className="text-[#2C2416] font-medium">15-дневный срок</strong>.
                </li>
                <li>
                  <strong className="text-[#2C2416] font-medium">Обжалование (ст. 15)</strong> — в{" "}
                  <strong className="text-[#2C2416] font-medium">
                    Национальный центр защиты персональных данных Республики Беларусь (НЦЗПД)
                  </strong>
                  .
                </li>
              </ul>

              <div className="bg-white/60 border border-[#E8DCC8] rounded-2xl p-5 space-y-2 text-xs sm:text-sm">
                <p className="font-medium text-[#2C2416]">
                  Подача заявления (ст. 14 Закона № 99-З):
                </p>
                <p>
                  Заявление подаётся письменно ({LEGAL_INFO.address}) или в виде электронного
                  документа на{" "}
                  <a
                    href={`mailto:${LEGAL_INFO.email}`}
                    className="underline text-[#2C2416] hover:text-[#C17B5C] font-mono"
                  >
                    {LEGAL_INFO.email}
                  </a>{" "}
                  (отзыв электронного согласия — также в той же форме) с указанием ФИО, адреса
                  проживания, даты рождения, сути требования, идентификационного номера (в случаях,
                  предусмотренных ст. 14 Закона № 99-З) и подписи.
                </p>
              </div>
            </section>

            <section id="s9" className="scroll-mt-8 space-y-3 border-b border-[#E8DCC8]/60 pb-10">
              <h2 className="text-xl sm:text-2xl font-serif font-normal text-[#2C2416] mb-3">
                9. Меры по обеспечению защиты персональных данных
              </h2>
              <p>
                Оператор применяет правовые, организационные и технические меры защиты согласно
                ст. 17 Закона № 99-З: шифрование HTTPS/TLS, разграничение доступа (RLS), приватное
                хранение вложений заказов с временными подписанными ссылками, аудит-логи и защиту
                от спама и перебора паролей.
              </p>
            </section>

            <section id="s10" className="scroll-mt-8 space-y-3 pb-6">
              <h2 className="text-xl sm:text-2xl font-serif font-normal text-[#2C2416] mb-3">
                10. Заключительные положения
              </h2>
              <p>
                Актуальная версия Политики размещена по адресу{" "}
                <span className="font-mono text-[#2C2416]">{LEGAL_INFO.siteUrl}/privacy</span>. По
                всем вопросам обращайтесь на{" "}
                <a
                  href={`mailto:${LEGAL_INFO.email}`}
                  className="text-[#2C2416] underline hover:text-[#C17B5C] font-mono"
                >
                  {LEGAL_INFO.email}
                </a>{" "}
                или через{" "}
                <Link href={contactHref} className="underline text-[#2C2416] hover:text-[#C17B5C]">
                  страницу заказа и контактов
                </Link>
                .
              </p>
            </section>
          </main>
        </div>
      </div>
    </div>
  )
}
