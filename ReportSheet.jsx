import { forwardRef } from 'react'
import { ADMIN_PHONE, VODAFONE_CASH, fmtMoney, num } from '../store'

/**
 * One printable financial sheet. The SAME element feeds both the print dialog
 * and the downloaded PDF, so paper and file can never drift apart.
 */
const ReportSheet = forwardRef(function ReportSheet(
  { months = [], totals = {}, topProducts = [], byCategory = [], settings = {}, currency = 'EGP', lang = 'ar', t, issuedAt = new Date() },
  ref,
) {
  const rtl = lang === 'ar'
  const dateStr = issuedAt.toISOString().slice(0, 10)
  const order = months

  const kpis = [
    { label: t('revenue'), value: fmtMoney(totals.revenue, currency) },
    { label: t('costOfGoods'), value: fmtMoney(totals.cogs, currency) },
    { label: t('totalExpenses'), value: fmtMoney(totals.expenses, currency) },
    { label: t('netProfit'), value: fmtMoney(totals.profit, currency) },
    { label: t('ordersCount'), value: String(totals.orders ?? 0) },
    { label: t('avgOrder'), value: fmtMoney(totals.orders ? num(totals.revenue) / num(totals.orders) : 0, currency) },
  ]

  return (
    <div
      ref={ref}
      dir={rtl ? 'rtl' : 'ltr'}
      className="mx-auto w-full max-w-[760px] bg-[#fffdf8] text-[#263a2b]"
    >
      {/* ── brand band ── */}
      <div className="bg-[#263a2b] px-7 py-6 text-[#f4ebdd]">
        <div className="flex items-start justify-between gap-5">
          <div className="flex items-center gap-3">
            <div className="grid h-14 w-14 shrink-0 place-items-center rounded-full border border-[#d4af37] bg-[#1a2a1e]">
              <span className="font-display text-[18px] tracking-[0.12em] text-[#e9d08a]">GS</span>
            </div>
            <div>
              <div className="font-display text-[20px] tracking-[0.2em] text-[#e9d08a]">GLOBAL STORE</div>
              <div className="font-display text-[15px] text-[#f4ebdd]">{t('brandAr')}</div>
              <div className="mt-0.5 text-[9.5px] tracking-[0.16em] text-[#e9d08a]/80">Under management of Hasnaa Kamal</div>
            </div>
          </div>
          <div className="text-end">
            <div className="text-[9px] font-bold uppercase tracking-[0.28em] text-[#d4af37]">{t('reportEyebrow')}</div>
            <div className="mt-1 font-display text-[17px] text-[#f4ebdd]">{t('reportTitle')}</div>
            <div className="mt-1 text-[10.5px] text-[#f4ebdd]/60">
              {t('issuedOn')}: <span className="font-mono">{dateStr}</span>
            </div>
          </div>
        </div>
      </div>
      <div className="h-[3px] bg-gradient-to-r from-[#8b1525] via-[#d4af37] to-[#8b1525]" />

      <div className="px-7 py-6">
        {/* ── kpi cards ── */}
        <div className="grid grid-cols-3 gap-2.5">
          {kpis.map((k, i) => (
            <div
              key={k.label}
              className={`rounded-lg border px-3 py-2 ${
                i === 3
                  ? 'border-[#d4af37] bg-[#f7efdc]'
                  : 'border-[#e2d8bf] bg-[#fbf6ea]'
              }`}
            >
              <div className="text-[8.5px] font-bold uppercase tracking-[0.12em] text-[#8f7220]">{k.label}</div>
              <div className="mt-1 font-display text-[14px] text-[#263a2b]">{k.value}</div>
            </div>
          ))}
        </div>

        {/* ── monthly table ── */}
        <div className="mt-6">
          <SectionTitle text={t('monthlyBreakdown')} />
          {order.length ? (
            <table className="w-full border-collapse text-[11px]">
              <thead>
                <tr className="bg-[#263a2b] text-[#e9d08a]">
                  <th className="px-2.5 py-2 text-start font-bold">{t('month')}</th>
                  <th className="px-2.5 py-2 text-end font-bold">{t('ordersCount')}</th>
                  <th className="px-2.5 py-2 text-end font-bold">{t('revenue')}</th>
                  <th className="px-2.5 py-2 text-end font-bold">{t('costOfGoods')}</th>
                  <th className="px-2.5 py-2 text-end font-bold">{t('totalExpenses')}</th>
                  <th className="px-2.5 py-2 text-end font-bold">{t('netProfit')}</th>
                </tr>
              </thead>
              <tbody>
                {order.map((m, i) => (
                  <tr key={m.key} className={i % 2 ? 'bg-[#faf5e9]' : 'bg-white'}>
                    <td className="border-b border-[#eee3c9] px-2.5 py-1.5 font-mono text-[10.5px] text-[#8f7220]">{m.key}</td>
                    <td className="border-b border-[#eee3c9] px-2.5 py-1.5 text-end tabular">{m.orders}</td>
                    <td className="border-b border-[#eee3c9] px-2.5 py-1.5 text-end tabular">{fmtMoney(m.revenue, currency)}</td>
                    <td className="border-b border-[#eee3c9] px-2.5 py-1.5 text-end tabular text-[#6e7a63]">{fmtMoney(m.cogs, currency)}</td>
                    <td className="border-b border-[#eee3c9] px-2.5 py-1.5 text-end tabular text-[#8b1525]">{fmtMoney(m.expenses, currency)}</td>
                    <td className={`border-b border-[#eee3c9] px-2.5 py-1.5 text-end font-bold tabular ${m.profit >= 0 ? 'text-[#2f6b45]' : 'text-[#8b1525]'}`}>
                      {fmtMoney(m.profit, currency)}
                    </td>
                  </tr>
                ))}
                <tr className="bg-[#263a2b] text-[#f4ebdd]">
                  <td className="px-2.5 py-2 font-bold">{t('total')}</td>
                  <td className="px-2.5 py-2 text-end tabular">{totals.orders ?? 0}</td>
                  <td className="px-2.5 py-2 text-end tabular">{fmtMoney(totals.revenue, currency)}</td>
                  <td className="px-2.5 py-2 text-end tabular">{fmtMoney(totals.cogs, currency)}</td>
                  <td className="px-2.5 py-2 text-end tabular">{fmtMoney(totals.expenses, currency)}</td>
                  <td className="px-2.5 py-2 text-end font-bold tabular text-[#e9d08a]">{fmtMoney(totals.profit, currency)}</td>
                </tr>
              </tbody>
            </table>
          ) : (
            <p className="rounded-lg border border-dashed border-[#e2d8bf] px-3 py-6 text-center text-[11px] text-[#8f7220]">
              {t('noDataYet')}
            </p>
          )}
        </div>

        {/* ── two columns ── */}
        <div className="mt-6 grid grid-cols-2 gap-5">
          <div>
            <SectionTitle text={t('topProductsReport')} />
            {topProducts.length ? (
              <table className="w-full border-collapse text-[10.5px]">
                <thead>
                  <tr className="bg-[#f2ead6] text-[#6e7a63]">
                    <th className="px-2 py-1.5 text-start font-bold">{t('item')}</th>
                    <th className="px-2 py-1.5 text-center font-bold">{t('quantity')}</th>
                    <th className="px-2 py-1.5 text-end font-bold">{t('revenue')}</th>
                  </tr>
                </thead>
                <tbody>
                  {topProducts.map((p) => (
                    <tr key={p.key} className="border-b border-[#eee3c9]">
                      <td className="px-2 py-1.5">{rtl ? p.name : p.nameEn || p.name}</td>
                      <td className="px-2 py-1.5 text-center tabular">{p.qty}</td>
                      <td className="px-2 py-1.5 text-end tabular">{fmtMoney(p.revenue, currency)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <p className="py-4 text-center text-[10.5px] text-[#8f7220]">{t('noDataYet')}</p>
            )}
          </div>

          <div>
            <SectionTitle text={t('expensesByCategory')} />
            {byCategory.length ? (
              <ul className="space-y-1.5">
                {byCategory.map((c) => {
                  const pct = totals.expenses ? Math.round((num(c.value) / num(totals.expenses)) * 100) : 0
                  return (
                    <li key={c.key}>
                      <div className="flex items-center justify-between text-[10.5px]">
                        <span>{c.key}</span>
                        <span className="tabular text-[#8b1525]">{fmtMoney(c.value, currency)} · {pct}%</span>
                      </div>
                      <div className="mt-0.5 h-1 overflow-hidden rounded-full bg-[#efe6d2]">
                        <div className="h-full rounded-full bg-[#8b1525]" style={{ width: `${Math.max(2, pct)}%` }} />
                      </div>
                    </li>
                  )
                })}
              </ul>
            ) : (
              <p className="py-4 text-center text-[10.5px] text-[#8f7220]">{t('noExpenses')}</p>
            )}
          </div>
        </div>

        {/* ── signature + contacts ── */}
        <div className="mt-7 flex items-end justify-between gap-6 border-t border-[#e2d8bf] pt-4">
          <div className="text-[9.5px] leading-relaxed text-[#6e7a63]">
            <div>
              {t('adminLine')}: <span dir="ltr">{settings.adminPhone || ADMIN_PHONE}</span>
              {' · '}
              {t('vodaCash')}: <span dir="ltr">{settings.vodafoneCash || VODAFONE_CASH}</span>
            </div>
            <div className="mt-1">{settings.address || ''}</div>
            <div className="mt-1 text-[#8f7220]">{t('reportFooterNote')}</div>
          </div>
          <div className="text-center">
            <div className="h-8 w-40 border-b border-[#8f7220]" />
            <div className="mt-1 text-[9.5px] text-[#6e7a63]">{t('managementLatin')}</div>
          </div>
        </div>
      </div>
    </div>
  )
})

function SectionTitle({ text }) {
  return (
    <div className="mb-2 flex items-center gap-2">
      <span className="h-[2px] w-6 bg-[#d4af37]" />
      <h3 className="font-display text-[13px] text-[#263a2b]">{text}</h3>
    </div>
  )
}

export default ReportSheet
