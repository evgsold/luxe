export default function PaymentLogos({ compact = false }: { compact?: boolean }) {
  const cardClass = compact
    ? 'inline-flex items-center justify-center px-2 py-1 rounded-lg bg-white border border-[#E8DCC8]'
    : 'inline-flex items-center justify-center px-2.5 py-1.5 rounded-xl bg-white border border-[#E8DCC8] shadow-xs'

  const imgClass = compact ? 'h-5 w-auto object-contain' : 'h-6 sm:h-7 w-auto object-contain'

const logos = [
  { src: '/payment-logos/mtbank-logo-color.svg', alt: 'ЗАО «МТБанк»' },
  { src: '/payment-logos/visa-logo-color.svg', alt: 'Visa' },
  { src: '/payment-logos/visa-secure-logo-color.svg', alt: 'Visa Secure' },
  { src: '/payment-logos/mastercard-logo-color.svg', alt: 'Mastercard' },
  { src: '/payment-logos/mastercard-idcheck-logo-color.svg', alt: 'Mastercard Identity Check' },
  { src: '/payment-logos/belkart-logo-color.svg', alt: 'БЕЛКАРТ' },
  { src: '/payment-logos/belkart-internet-parol-logo-color.svg', alt: 'БЕЛКАРТ ИнтернетПароль' },
  { src: '/payment-logos/erip-logo-color.svg', alt: 'ЕРИП' }, 
  { src: '/payment-logos/webpay-logo-color.svg', alt: 'WebPay' }, 
];

  return (
    <div
      className="flex flex-wrap items-center gap-2"
      aria-label="Логотипы банка-эквайера и платёжных систем"
    >
      {logos.map((logo) => (
        <span key={logo.src} className={cardClass} title={logo.alt}>
          <img src={logo.src} alt={logo.alt} loading="lazy" className={imgClass} />
        </span>
      ))}
    </div>
  )
}
