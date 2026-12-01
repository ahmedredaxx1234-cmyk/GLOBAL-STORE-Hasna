import { forwardRef } from 'react'
import { ADMIN_PHONE, VODAFONE_CASH, fmtDate, fmtMoney, orderItemsTotal, num } from '../store'

const Receipt = forwardRef(function Receipt({ order, settings = {}, t, lang }, ref) {
  const currency = order?.currency || settings.currency || 'EGP'
  const items = order?.items || []
  const totals = orderItemsTotal(items)
  const subtotal = num(order?.subtotal ?? totals.subtotal)
  const discount = num(order?.discountTotal ?? totals.discount)
  const shipping = num(order?.shipping)
  const total = num(order?.total ?? subtotal + shipping)

  return (
    <div
      ref={ref}
      dir={lang === 'ar' ? 'rtl' : 'ltr'}
      className="mx-auto w-full max-w-[720px] bg-white px-5 py-6 text-[#263a2b] sm:px-8 sm:py-8"
    >
      <div className="flex items-start justify-between gap-4 border-b border-[#d4af37]/50 pb-4">
        <div>
          <div className="font-display text-[22px] tracking-[0.18em] text-[#8f7220]">GLOBAL STORE</div>
          <div className="text-[13px] text-[#4c5c4e]">{lang === 'ar' ? 'فتافيت السكر' : 'فتافيت السكر'}</div>
          <div className="mt-1 text-[11px] tracking-wide text-[#8f7220]">Under management of Hasnaa Kamal</div>
        </div>
        <div className="text-end">
          <div className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#8b1525]">
            {t('receipt')}
          </div>
          <div className="mt-1 font-display text-[16px]">{order?.orderNo}</div>
          <div className="text-[12px] text-[#4c5c4e]">
            {t('orderCode')}: <span className="font-bold tracking-wider">{order?.code}</span>
          </div>
        </div>
      </div>

      <div className="grid gap-4 border-b border-[#d4af37]/30 py-4 sm:grid-cols-2">
        <div>
          <div className="mb-1 text-[11px] font-bold uppercase tracking-[0.18em] text-[#8f7220]">{t('customerInfo')}</div>
          <div className="text-[14px] font-semibold">{order?.customerName}</div>
          <div className="text-[12.5px] leading-relaxed text-[#4c5c4e]">{order?.address}</div>
          <div className="text-[12.5px] text-[#4c5c4e]">{order?.phone}</div>
        </div>
        <div className="sm:text-end">
          <div className="mb-1 text-[11px] font-bold uppercase tracking-[0.18em] text-[#8f7220]">{t('orderDate')}</div>
          <div className="text-[13px]">{fmtDate(order?.date || order?.createdAt, lang)}</div>
          {order?.note ? (
            <div className="mt-2 text-[12px] text-[#4c5c4e]">
              <span className="font-semibold">{t('notes')}: </span>
              {order.note}
            </div>
          ) : null}
        </div>
      </div>

      <table className="mt-4 w-full border-collapse text-[12.5px]">
        <thead>
          <tr className="bg-[#f2ecdc] text-[11px] uppercase tracking-wider text-[#4c5c4e]">
            <th className="px-2 py-2 text-start font-bold">{t('item')}</th>
            <th className="px-2 py-2 text-start font-bold">{t('code')}</th>
            <th className="px-2 py-2 text-center font-bold">{t('quantity')}</th>
            <th className="px-2 py-2 text-end font-bold">{t('price')}</th>
            <th className="px-2 py-2 text-end font-bold">{t('total')}</th>
          </tr>
        </thead>
        <tbody>
          {items.map((it, i) => (
            <tr key={`${it.code || it.productId || i}`} className="border-b border-[#e6dfcd]">
              <td className="px-2 py-2">
                {lang === 'ar' ? it.name : it.nameEn || it.name}
                {num(it.oldPrice) > num(it.price) && (
                  <span className="mx-1 text-[11px] text-[#8b1525] line-through">{fmtMoney(it.oldPrice, currency)}</span>
                )}
              </td>
              <td className="px-2 py-2 font-mono text-[11px] text-[#4c5c4e]">{it.code || '—'}</td>
              <td className="px-2 py-2 text-center tabular">{it.qty}</td>
              <td className="px-2 py-2 text-end tabular">{fmtMoney(it.price, currency)}</td>
              <td className="px-2 py-2 text-end tabular font-semibold">{fmtMoney(num(it.price) * num(it.qty), currency)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="mt-4 ms-auto w-full max-w-[320px] space-y-1.5 text-[13px]">
        <Row label={t('subtotal')} value={fmtMoney(subtotal, currency)} />
        {discount > 0 && <Row label={t('discount')} value={`− ${fmtMoney(discount, currency)}`} tone="ruby" />}
        <Row label={t('shipping')} value={shipping ? fmtMoney(shipping, currency) : '—'} />
        <div className="mt-1 flex items-center justify-between border-t border-[#d4af37]/60 pt-2">
          <span className="text-[13px] font-bold uppercase tracking-wider text-[#8f7220]">{t('total')}</span>
          <span className="font-display text-[19px] font-semibold">{fmtMoney(total, currency)}</span>
        </div>
      </div>

      <div className="mt-6 border-t border-[#d4af37]/40 pt-3 text-center text-[10.5px] leading-relaxed text-[#6e7a63]">
        <div>{settings.address || ''} {settings.phone ? `· ${settings.phone}` : ''}</div>
        <div className="mt-1">
          {t('vodaCash')}: <span dir="ltr">{settings.vodafoneCash || VODAFONE_CASH}</span>
          {' · '}
          {t('adminLine')}: <span dir="ltr">{settings.adminPhone || ADMIN_PHONE}</span>
        </div>
        <div className="mt-1">{t('policyText')}</div>
      </div>
    </div>
  )
})

function Row({ label, value, tone }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-[#4c5c4e]">{label}</span>
      <span className={`tabular ${tone === 'ruby' ? 'text-[#8b1525]' : ''}`}>{value}</span>
    </div>
  )
}

export default Receipt
