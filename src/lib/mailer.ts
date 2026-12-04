import nodemailer from 'nodemailer'
import { LEGAL_INFO } from '@/lib/legal'
import { logAuditEvent, type DeliveryMethod } from '@/lib/supabase'

const DELIVERY_NAMES: Record<DeliveryMethod, string> = {
  pickup: 'Самовывоз (г. Минск, ул. Шорная, д. 20)',
  courier_minsk: 'Курьерская доставка по г. Минску',
  post_belarus: 'Доставка по Беларуси (Европочта / Белпочта)',
  cdek_russia: 'Доставка в Россию (СДЭК)',
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

export interface ReceiptEmailPayload {
  orderId: number
  trackingCode: string
  createdAt: Date
  customerName: string
  customerPhone: string
  customerEmail: string
  productName: string
  quantity: number
  unitPriceByn: number | null
  itemsTotalByn: number | null
  deliveryMethod: DeliveryMethod
  deliverySubtype: string
  deliveryAddress: string
  deliveryCost: number | null
  deliveryCurrency: string
  colorPreference: string
  comment: string
}

function resolveSmtpConfig() {
  const user =
    process.env.SMTP_USER?.trim() ||
    process.env.EMAIL_USER?.trim() ||
    process.env.MAIL_USER?.trim() ||
    process.env.GMAIL_USER?.trim() ||
    process.env.NODEMAILER_USER?.trim() ||
    ''

  const pass =
    process.env.SMTP_PASS?.trim() ||
    process.env.EMAIL_PASS?.trim() ||
    process.env.MAIL_PASS?.trim() ||
    process.env.GMAIL_PASS?.trim() ||
    process.env.NODEMAILER_PASS?.trim() ||
    ''

  const host = process.env.SMTP_HOST?.trim() || 'smtp.gmail.com'
  const port = Number(process.env.SMTP_PORT || 465)
  const secure = process.env.SMTP_SECURE ? process.env.SMTP_SECURE === 'true' : port === 465
  const from = process.env.SMTP_FROM?.trim() || (user ? `"${LEGAL_INFO.brandName}" <${user}>` : '')
  const adminNotifyEmail = process.env.ADMIN_NOTIFY_EMAIL?.trim() || user

  return { host, port, secure, user, pass, from, adminNotifyEmail }
}

export async function sendOrderReceiptEmail(payload: ReceiptEmailPayload): Promise<boolean> {
  const smtp = resolveSmtpConfig()

  if (!smtp.user || !smtp.pass) {
    await logAuditEvent('email.skipped', 'system', {
      orderId: payload.orderId,
      reason: 'Не заданы SMTP_USER и SMTP_PASS в .env.local',
    })
    return false
  }

  const customerTo = payload.customerEmail.trim()
  const adminTo = smtp.adminNotifyEmail.trim()

  if (!customerTo && !adminTo) {
    return false
  }

  const dateMinsk = payload.createdAt.toLocaleString('ru-RU', {
    timeZone: 'Europe/Minsk',
  })
  const trackUrl = `${LEGAL_INFO.siteUrl.replace(/\/+$/, '')}/ru/track?code=${encodeURIComponent(
    payload.trackingCode
  )}`

  const deliveryLabel = DELIVERY_NAMES[payload.deliveryMethod] ?? payload.deliveryMethod
  const subtypeLabel =
    payload.deliverySubtype === 'pvz'
      ? ' (до ПВЗ)'
      : payload.deliverySubtype === 'door'
        ? ' (до двери)'
        : ''

  const itemsSumStr =
    payload.itemsTotalByn !== null ? `${payload.itemsTotalByn.toFixed(2)} BYN` : 'По согласованию'

  const deliverySumStr =
    payload.deliveryCost === 0
      ? 'Бесплатно'
      : payload.deliveryCost !== null
        ? `${payload.deliveryCost.toFixed(2)} ${payload.deliveryCurrency}`
        : 'По тарифам службы доставки'

  let grandTotalStr = itemsSumStr
  if (payload.itemsTotalByn !== null) {
    if (payload.deliveryCost !== null && payload.deliveryCurrency === 'BYN') {
      grandTotalStr = `${(payload.itemsTotalByn + payload.deliveryCost).toFixed(2)} BYN`
    } else if (payload.deliveryCost !== null && payload.deliveryCost > 0) {
      grandTotalStr = `${payload.itemsTotalByn.toFixed(2)} BYN + ${payload.deliveryCost.toFixed(
        2
      )} ${payload.deliveryCurrency}`
    }
  }

  const htmlReceipt = `<!DOCTYPE html>
<html lang="ru">
<head>
  <meta charset="utf-8" />
  <title>Чек заказа #${payload.orderId} (${escapeHtml(payload.trackingCode)})</title>
</head>
<body style="margin:0;padding:24px;background-color:#FAF7F2;color:#2C2416;font-family:Arial,Helvetica,sans-serif;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;margin:0 auto;background:#FFFFFF;border:1px solid #E8DCC8;border-radius:16px;overflow:hidden;">
    <tr>
      <td style="background:#2C2416;color:#FAF7F2;padding:24px 28px;">
        <div style="font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#C17B5C;margin-bottom:6px;">ЭЛЕКТРОННЫЙ ЧЕК / ЗАЯВКА</div>
        <div style="font-size:24px;font-weight:400;">${escapeHtml(LEGAL_INFO.brandName)}</div>
        <div style="font-size:13px;color:#E8DCC8;margin-top:4px;">Заказ #${payload.orderId} · Код отслеживания: <strong>${escapeHtml(payload.trackingCode)}</strong></div>
      </td>
    </tr>
    <tr>
      <td style="padding:24px 28px;font-size:14px;line-height:1.6;">
        <p style="margin:0 0 14px;">Здравствуйте, <strong>${escapeHtml(payload.customerName)}</strong>!</p>
        <p style="margin:0 0 18px;color:#6B5D4F;">Ваш заказ успешно оформлен и передан в обработку. Ниже — электронный чек и детали заказа.</p>

        <table width="100%" cellspacing="0" cellpadding="8" style="border:1px dashed #E8DCC8;border-radius:12px;background:#FAF7F2;font-size:13px;margin-bottom:18px;">
          <tr>
            <td style="color:#8C7E72;border-bottom:1px solid #E8DCC8;">Продавец:</td>
            <td style="text-align:right;border-bottom:1px solid #E8DCC8;"><strong>${escapeHtml(LEGAL_INFO.operatorName)}</strong></td>
          </tr>
          <tr>
            <td style="color:#8C7E72;border-bottom:1px solid #E8DCC8;">УНП:</td>
            <td style="text-align:right;border-bottom:1px solid #E8DCC8;">${escapeHtml(LEGAL_INFO.unp)}</td>
          </tr>
          <tr>
            <td style="color:#8C7E72;border-bottom:1px solid #E8DCC8;">Дата и время (Минск):</td>
            <td style="text-align:right;border-bottom:1px solid #E8DCC8;">${escapeHtml(dateMinsk)}</td>
          </tr>
          <tr>
            <td style="color:#8C7E72;border-bottom:1px solid #E8DCC8;">Покупатель / тел.:</td>
            <td style="text-align:right;border-bottom:1px solid #E8DCC8;">${escapeHtml(payload.customerName)} (${escapeHtml(payload.customerPhone)})</td>
          </tr>
          <tr>
            <td style="color:#8C7E72;border-bottom:1px solid #E8DCC8;">Товар / услуга:</td>
            <td style="text-align:right;border-bottom:1px solid #E8DCC8;"><strong>${escapeHtml(payload.productName)} × ${payload.quantity} шт.</strong></td>
          </tr>
          ${
            payload.colorPreference
              ? `<tr><td style="color:#8C7E72;border-bottom:1px solid #E8DCC8;">Цвет / оттенок:</td><td style="text-align:right;border-bottom:1px solid #E8DCC8;">${escapeHtml(payload.colorPreference)}</td></tr>`
              : ''
          }
          <tr>
            <td style="color:#8C7E72;border-bottom:1px solid #E8DCC8;">Стоимость изделия:</td>
            <td style="text-align:right;border-bottom:1px solid #E8DCC8;">${escapeHtml(itemsSumStr)}</td>
          </tr>
          <tr>
            <td style="color:#8C7E72;border-bottom:1px solid #E8DCC8;">Способ получения:</td>
            <td style="text-align:right;border-bottom:1px solid #E8DCC8;">${escapeHtml(deliveryLabel + subtypeLabel)}</td>
          </tr>
          ${
            payload.deliveryAddress
              ? `<tr><td style="color:#8C7E72;border-bottom:1px solid #E8DCC8;">Адрес / ПВЗ:</td><td style="text-align:right;border-bottom:1px solid #E8DCC8;">${escapeHtml(payload.deliveryAddress)}</td></tr>`
              : ''
          }
          <tr>
            <td style="color:#8C7E72;border-bottom:1px solid #E8DCC8;">Доставка:</td>
            <td style="text-align:right;border-bottom:1px solid #E8DCC8;">${escapeHtml(deliverySumStr)}</td>
          </tr>
          <tr>
            <td style="font-size:15px;font-weight:700;padding-top:12px;">ИТОГО (основная валюта BYN):</td>
            <td style="font-size:16px;font-weight:700;text-align:right;color:#C17B5C;padding-top:12px;">${escapeHtml(grandTotalStr)}</td>
          </tr>
        </table>

        <div style="text-align:center;margin:22px 0;">
          <a href="${escapeHtml(trackUrl)}" style="display:inline-block;padding:12px 26px;background:#2C2416;color:#FAF7F2;text-decoration:none;border-radius:999px;font-size:13px;font-weight:600;">
            Отследить статус заказа
          </a>
        </div>

        <p style="font-size:12px;color:#8C7E72;border-top:1px solid #E8DCC8;padding-top:14px;margin:0;">
          ${escapeHtml(LEGAL_INFO.orderSchedule)}<br/>
          Контакты: ${escapeHtml(LEGAL_INFO.phone)} · ${escapeHtml(LEGAL_INFO.email)}<br/>
          Адрес: ${escapeHtml(LEGAL_INFO.legalAddress)}
        </p>
      </td>
    </tr>
  </table>
</body>
</html>`

  const textReceipt = [
    `ЧЕК / ПОДТВЕРЖДЕНИЕ ЗАКАЗА #${payload.orderId}`,
    `Код отслеживания: ${payload.trackingCode}`,
    `Дата: ${dateMinsk}`,
    `Продавец: ${LEGAL_INFO.operatorName}, УНП ${LEGAL_INFO.unp}`,
    `Покупатель: ${payload.customerName} (${payload.customerPhone})`,
    `Изделие: ${payload.productName} x ${payload.quantity} шт.`,
    payload.colorPreference ? `Цвет: ${payload.colorPreference}` : '',
    `Стоимость изделия: ${itemsSumStr}`,
    `Доставка: ${deliveryLabel}${subtypeLabel} (${deliverySumStr})`,
    payload.deliveryAddress ? `Адрес: ${payload.deliveryAddress}` : '',
    `ИТОГО: ${grandTotalStr}`,
    `Отследить заказ: ${trackUrl}`,
    `Контакты: ${LEGAL_INFO.phone}, ${LEGAL_INFO.email}`,
  ]
    .filter(Boolean)
    .join('\n')

  try {
    const transporter = nodemailer.createTransport({
      host: smtp.host,
      port: smtp.port,
      secure: smtp.secure,
      auth: { user: smtp.user, pass: smtp.pass },
    })

    let customerSent = false

    // 1. Отправка чека покупателю (если указан email)
    if (customerTo) {
      await transporter.sendMail({
        from: smtp.from,
        to: customerTo,
        subject: `Чек по заказу #${payload.orderId} (${payload.trackingCode}) — ${LEGAL_INFO.brandName}`,
        text: textReceipt,
        html: htmlReceipt,
        attachments: [
          {
            filename: `receipt-${payload.trackingCode}.html`,
            content: htmlReceipt,
            contentType: 'text/html; charset=utf-8',
          },
        ],
      })
      customerSent = true
    }

    // 2. Копия / уведомление мастерской (если это не тот же самый email)
    if (adminTo && adminTo.toLowerCase() !== customerTo.toLowerCase()) {
      await transporter
        .sendMail({
          from: smtp.from,
          to: adminTo,
          subject: `Новый заказ #${payload.orderId} (${payload.trackingCode}) — ${payload.productName}`,
          text: textReceipt,
          html: htmlReceipt,
        })
        .catch(() => undefined)
    }

    await logAuditEvent('email.sent', 'system', {
      orderId: payload.orderId,
      to: customerTo || adminTo,
      adminNotified: Boolean(adminTo),
    })

    return customerSent
  } catch (err) {
    await logAuditEvent('email.failed', 'system', {
      orderId: payload.orderId,
      to: customerTo || adminTo,
      host: smtp.host,
      port: smtp.port,
      error: err instanceof Error ? err.message : 'Unknown SMTP error',
    })
    return false
  }
}
