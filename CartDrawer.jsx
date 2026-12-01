import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { db } from '../lib/db'
import { print } from '../lib/print'
import { share } from '../lib/share'
import { preparePdf, savePdf } from '../pdf'
import { ADMIN_PHONE, COLL, STORE_GROUP, VODAFONE_CASH, fmtMoney, intlDigits, makeOrderCode, makeOrderNumber, num, orderItemsTotal, sayError } from '../store'
import Receipt from './Receipt'
import { GoldButton, TextArea, TextInput } from './ui'

const SHELL = () => document.getElementById('app-shell') || document.body

export default function CartDrawer({ open, onClose, cart, setQty, removeItem, clearCart, settings, t, lang }) {
  const currency = settings.currency || 'EGP'
  const shipping = num(settings.shippingFee)
  // the administration's line (special orders) and the wallet that receives transfers
  const adminPhone = String(settings.adminPhone || ADMIN_PHONE)
  const vodaCash = String(settings.vodafoneCash || VODAFONE_CASH)
  const waNumber = settings.whatsapp || adminPhone
  const [step, setStep] = useState('cart')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [form, setForm] = useState({ customerName: '', phone: '', address: '', note: '' })
  const [order, setOrder] = useState(null)
  const [exporting, setExporting] = useState(false)
  const [pdfMsg, setPdfMsg] = useState('')
  const [pdfWarn, setPdfWarn] = useState('')
  // a built file kept for a second, tap-fresh save attempt
  const [pendingPdf, setPendingPdf] = useState(null)
  const [copied, setCopied] = useState('')
  const receiptRef = useRef(null)

  const totals = useMemo(() => {
    const list = cart.map((i) => ({ price: i.price, oldPrice: i.oldPrice || i.price, qty: i.qty, cost: i.cost }))
    const t0 = orderItemsTotal(list)
    return {
      subtotal: t0.subtotal,
      discount: t0.discount,
      cost: t0.cost,
      total: t0.subtotal + shipping,
      count: cart.reduce((s, i) => s + num(i.qty), 0),
    }
  }, [cart, shipping])

  const wasOpen = useRef(open)
  useEffect(() => {
    // a fresh visit to the drawer after a finished order starts on the cart again
    if (open && !wasOpen.current && step === 'receipt' && cart.length > 0) setStep('cart')
    wasOpen.current = open
  }, [open, step, cart.length])

  if (!open) return null

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  async function placeOrder() {
    setError('')
    if (!form.customerName.trim() || !form.address.trim() || form.phone.replace(/\D/g, '').length < 8) {
      setError(t('required'))
      return
    }
    if (!cart.length) return
    setBusy(true)
    try {
      const payload = {
        orderNo: makeOrderNumber(),
        code: makeOrderCode(),
        customerName: form.customerName.trim(),
        phone: form.phone.trim(),
        address: form.address.trim(),
        note: form.note.trim(),
        items: cart.map((i) => ({
          productId: i.id,
          code: i.code,
          name: i.name,
          nameEn: i.nameEn || i.name,
          price: num(i.price),
          oldPrice: num(i.oldPrice || i.price),
          cost: num(i.cost),
          qty: num(i.qty),
        })),
        subtotal: totals.subtotal,
        discountTotal: totals.discount,
        shipping,
        total: totals.total,
        currency,
        itemCount: totals.count,
        status: 'new',
        date: new Date().toISOString(),
      }
      const saved = await db.insertShared(COLL.orders, payload, undefined, {
        groupId: STORE_GROUP,
        visibleTo: 'creator-and-admin',
      })
      setOrder(saved || payload)

      // best-effort: keep sold counters + stock in step with the real order
      for (const it of payload.items) {
        if (!it.productId) continue
        try {
          const bumped = await db.incrementShared(COLL.stats, it.productId, 'sold', it.qty)
          if (!bumped) {
            await db.insertShared(COLL.stats, { sold: it.qty }, it.productId, {
              visibleTo: 'public',
              writableBy: 'anyone',
            })
          }
        } catch { /* counter is not critical */ }
        try {
          const prod = cart.find((c) => c.id === it.productId)
          const stock = prod ? Number(prod.stock) : NaN
          if (Number.isFinite(stock) && stock > 0) {
            await db.incrementShared(COLL.products, it.productId, 'stock', -it.qty)
          }
        } catch { /* stock is not critical */ }
      }

      clearCart()
      setPdfMsg('')
      setPdfWarn('')
      setPendingPdf(null)
      setStep('receipt')
    } catch (e) {
      setError(sayError(e, lang))
    } finally {
      setBusy(false)
    }
  }

  async function copyNumber(value) {
    try {
      await navigator.clipboard.writeText(value)
    } catch { /* clipboard blocked — the number is on screen anyway */ }
    setCopied(value)
    setTimeout(() => setCopied(''), 1800)
  }

  async function withSheet(fn) {
    setExporting(true)
    setError('')
    try {
      await fn()
    } catch (e) {
      setError(sayError(e, lang))
    } finally {
      setExporting(false)
    }
  }

  function receiptName() {
    return `receipt-${String(order?.orderNo || 'order').replace(/[^A-Za-z0-9._-]+/g, '-')}.pdf`
  }

  // Two steps on purpose: the render is slow, the hand-off must be quick (see
  // src/pdf.js). A refused hand-off keeps the file for one more tap.
  async function exportReceiptPdf() {
    const name = receiptName()
    setPdfMsg('')
    setPdfWarn('')
    setPendingPdf(null)
    const file = await preparePdf(receiptRef.current, {
      filename: name,
      title: order?.orderNo,
      fit: 'page',
    })
    setPendingPdf({ file, name })
    const landed = await savePdf(file, name)
    if (landed) {
      setPdfMsg(t('pdfReady'))
      setPendingPdf(null)
    } else {
      setPdfWarn(t('pdfNotSaved'))
    }
  }

  async function saveReceiptAgain() {
    if (!pendingPdf) return
    setExporting(true)
    setPdfWarn('')
    try {
      const landed = await savePdf(pendingPdf.file, pendingPdf.name)
      if (landed) {
        setPdfMsg(t('pdfReady'))
        setPendingPdf(null)
      } else {
        setPdfWarn(t('pdfNotSaved'))
      }
    } finally {
      setExporting(false)
    }
  }

  const waText = order
    ? [
        `${t('newOrder')} — GLOBAL STORE`,
        `${t('orderNo')}: ${order.orderNo}`,
        `${t('orderCode')}: ${order.code}`,
        `${t('customerName')}: ${order.customerName}`,
        `${t('address')}: ${order.address}`,
        `${t('phone')}: ${order.phone}`,
        '',
        ...(order.items || []).map((i) => `• ${lang === 'ar' ? i.name : i.nameEn || i.name} ×${i.qty} = ${fmtMoney(num(i.price) * num(i.qty), currency)}`),
        '',
        `${t('total')}: ${fmtMoney(order.total, currency)}`,
      ].join('\n')
    : ''

  return createPortal(
    <div className="font-ar fixed inset-0 z-[55] flex" style={{ height: 'var(--visual-height, 100dvh)' }}>
      <div className="flex-1 bg-black/60 backdrop-blur-[2px]" onClick={onClose} />
      <aside className="flex h-full w-full max-w-md flex-col border-s border-[#d4af37]/40 bg-[#f4ebdd] shadow-2xl">
        <header className="flex items-center justify-between gap-3 border-b border-[#d4af37]/30 px-4 py-3.5 pt-[calc(0.9rem+env(safe-area-inset-top))]">
          <div>
            <div className="track-latin text-[10px] font-bold uppercase tracking-[0.3em] text-[#8f7220]">GLOBAL STORE</div>
            <h2 className="font-display text-[19px] text-[#263a2b]">
              {step === 'receipt' ? t('receipt') : step === 'form' ? t('checkoutTitle') : t('cart')}
            </h2>
          </div>
          <button onClick={onClose} className="grid h-10 w-10 place-items-center rounded-full border border-[#d4af37]/40 text-[#8f7220] hover:bg-[#d4af37]/10">
            ✕
          </button>
        </header>

        <div className="flex-1 overflow-y-auto px-4 py-4">
          {step === 'cart' && (
            <>
              {!cart.length ? (
                <div className="px-2 py-16 text-center">
                  <div className="mx-auto mb-3 grid h-14 w-14 place-items-center rounded-full border border-[#d4af37]/50 text-2xl text-[#8f7220]">✦</div>
                  <p className="font-display text-[19px]">{t('cartEmpty')}</p>
                  <p className="mt-1 text-[13px] text-[#6e7a63]">{t('cartEmptyHint')}</p>
                  <GoldButton className="mt-5" variant="dark" onClick={onClose}>
                    {t('continueShopping')}
                  </GoldButton>
                </div>
              ) : (
                <ul className="space-y-3">
                  {cart.map((i) => (
                    <li key={i.id} className="flex gap-3 rounded-xl border border-[#d4af37]/25 bg-[#fff9f0] p-2.5">
                      <div className="h-16 w-16 shrink-0 overflow-hidden rounded-lg bg-[#fff9f0]">
                        {i.image ? (
                          <img src={i.image} alt="" className="h-full w-full object-cover" />
                        ) : (
                          <div className="grid h-full w-full place-items-center text-[10px] text-[#8f7220]">GS</div>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[13.5px] font-semibold text-[#263a2b]">{lang === 'ar' ? i.name : i.nameEn || i.name}</p>
                        <p className="font-mono text-[10.5px] text-[#a8b3a2]">{i.code}</p>
                        <div className="mt-1 flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5">
                            <button onClick={() => setQty(i.id, num(i.qty) - 1)} className="grid h-7 w-7 place-items-center rounded-md border border-[#d4af37]/40 text-[#8f7220]">−</button>
                            <span className="w-6 text-center text-[13px] tabular">{i.qty}</span>
                            <button onClick={() => setQty(i.id, num(i.qty) + 1)} className="grid h-7 w-7 place-items-center rounded-md border border-[#d4af37]/40 text-[#8f7220]">+</button>
                          </div>
                          <span className="text-[13.5px] font-bold tabular">{fmtMoney(num(i.price) * num(i.qty), currency)}</span>
                        </div>
                      </div>
                      <button onClick={() => removeItem(i.id)} className="self-start text-[11px] text-[#8b1525]/80 hover:underline">✕</button>
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}

          {step === 'form' && (
            <div className="space-y-3.5">
              <p className="rounded-xl bg-[#263a2b] px-3.5 py-2.5 text-[12px] leading-relaxed text-[#e9d08a]">{t('checkoutHint')}</p>
              <label className="block">
                <span className="mb-1.5 block text-[13px] font-semibold text-[#3f5145]">{t('customerName')} *</span>
                <TextInput value={form.customerName} onChange={set('customerName')} placeholder="—" />
              </label>
              <label className="block">
                <span className="mb-1.5 block text-[13px] font-semibold text-[#3f5145]">{t('phone')} *</span>
                <TextInput value={form.phone} onChange={set('phone')} inputMode="tel" placeholder="+20 10 0000 0000" />
              </label>
              <label className="block">
                <span className="mb-1.5 block text-[13px] font-semibold text-[#3f5145]">{t('address')} *</span>
                <TextArea value={form.address} onChange={set('address')} placeholder="—" />
              </label>
              <label className="block">
                <span className="mb-1.5 block text-[13px] font-semibold text-[#3f5145]">{t('notes')}</span>
                <TextArea value={form.note} onChange={set('note')} placeholder={t('notesPlaceholder')} />
              </label>

              <div className="rounded-xl border border-[#d4af37]/30 bg-[#fff9f0] p-3 text-[13px]">
                <Line label={`${t('itemsCount')} (${totals.count})`} value={fmtMoney(totals.subtotal, currency)} />
                {totals.discount > 0 && <Line label={t('discount')} value={`− ${fmtMoney(totals.discount, currency)}`} ruby />}
                <Line label={t('shipping')} value={shipping ? fmtMoney(shipping, currency) : '—'} />
                <div className="mt-2 flex items-center justify-between border-t border-[#d4af37]/40 pt-2">
                  <span className="font-bold text-[#8f7220]">{t('total')}</span>
                  <span className="font-display text-[17px] font-semibold">{fmtMoney(totals.total, currency)}</span>
                </div>
              </div>

              <div className="rounded-xl border border-[#d4af37]/35 bg-[#263a2b] p-3.5 text-[#f4ebdd]">
                <div className="text-[10px] font-bold uppercase tracking-[0.28em] text-[#d4af37]">{t('paymentMethods')}</div>
                <div className="mt-2 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-[11.5px] text-[#e9d08a]">{t('vodaCash')}</div>
                    <div className="font-num text-[17px] font-bold tracking-[0.06em]" dir="ltr">{vodaCash}</div>
                  </div>
                  <button
                    onClick={() => copyNumber(vodaCash)}
                    className="shrink-0 rounded-full border border-[#d4af37]/45 px-3 py-1.5 text-[11px] font-bold text-[#e9d08a] transition hover:bg-[#d4af37]/15"
                  >
                    {copied === vodaCash ? t('numberCopied') : t('copyNumber')}
                  </button>
                </div>
                <p className="mt-2 text-[11px] leading-relaxed text-[#f4ebdd]/70">{t('payVodaHint')}</p>
                <div className="mt-2 flex items-center justify-between gap-2 border-t border-[#d4af37]/20 pt-2">
                  <span className="text-[11px] text-[#e9d08a]/85">{t('adminLine')}</span>
                  <span className="font-num text-[12.5px] font-bold tracking-[0.06em]" dir="ltr">{adminPhone}</span>
                </div>
              </div>
            </div>
          )}

          {step === 'receipt' && order && (
            <div className="space-y-3">
              <div className="rounded-xl border border-[#d4af37]/40 bg-[#fff9f0]/80 px-4 py-3 text-center">
                <p className="font-display text-[18px] text-[#263a2b]">{t('orderPlaced')}</p>
                <p className="mt-1 text-[12px] text-[#6e7a63]">{t('orderPlacedHint')}</p>
                <div className="mt-2 flex flex-wrap items-center justify-center gap-2 text-[12px]">
                  <span className="rounded-full bg-[#263a2b] px-3 py-1 font-mono text-[#e9d08a]">{order.orderNo}</span>
                  <span className="rounded-full border border-[#8b1525]/40 bg-[#8b1525]/5 px-3 py-1 font-mono text-[#8b1525]">{order.code}</span>
                </div>
              </div>
              <div className="overflow-hidden rounded-xl border border-[#d4af37]/30 bg-[#fff9f0]">
                <Receipt ref={receiptRef} order={order} settings={settings} t={t} lang={lang} />
              </div>
            </div>
          )}

          {error && <p className="mt-3 rounded-lg bg-[#8b1525]/10 px-3 py-2 text-[12.5px] text-[#8b1525]">{error}</p>}
        </div>

        <footer className="border-t border-[#d4af37]/30 bg-[#fff9f0]/60 px-4 py-3 pb-[calc(0.9rem+env(safe-area-inset-bottom))]">
          {step === 'cart' && cart.length > 0 && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-[13.5px]">
                <span className="text-[#4c5c4e]">{t('total')}</span>
                <span className="font-display text-[19px] font-semibold">{fmtMoney(totals.total, currency)}</span>
              </div>
              <GoldButton className="w-full py-3" onClick={() => setStep('form')}>{t('checkout')}</GoldButton>
              <div className="flex items-center justify-between">
                <button onClick={clearCart} className="text-[12px] text-[#8b1525] hover:underline">{t('clearCart')}</button>
                <button onClick={onClose} className="text-[12px] text-[#8f7220] hover:underline">{t('continueShopping')}</button>
              </div>
            </div>
          )}

          {step === 'form' && (
            <div className="flex gap-2">
              <GoldButton variant="outline" className="flex-1" onClick={() => setStep('cart')}>{t('back')}</GoldButton>
              <GoldButton className="flex-[2] py-3" disabled={busy} onClick={placeOrder}>
                {busy ? t('sending') : t('confirmOrder')}
              </GoldButton>
            </div>
          )}

          {step === 'receipt' && order && (
            <div className="space-y-2">
              <div className="grid grid-cols-2 gap-2">
                <GoldButton variant="outline" disabled={exporting} onClick={() => withSheet(() => print.printElement(receiptRef.current, { title: order.orderNo }))}>
                  {t('printReceipt')}
                </GoldButton>
                <GoldButton
                  variant="outline"
                  disabled={exporting}
                  onClick={() => withSheet(exportReceiptPdf)}
                >
                  {exporting ? t('preparing') : t('downloadPdf')}
                </GoldButton>
              </div>
              {pdfMsg && (
                <div className="rounded-lg bg-emerald-500/10 px-3 py-2 text-[12px] font-semibold text-emerald-800">
                  <div>{pdfMsg}</div>
                  <div className="mt-0.5 text-[10.5px] font-normal text-emerald-900/70">{t('pdfWhere')}</div>
                </div>
              )}
              {pdfWarn && (
                <div className="rounded-lg bg-[#d4af37]/20 px-3 py-2">
                  <p className="text-[12px] font-semibold leading-relaxed text-[#6b4e12]">{pdfWarn}</p>
                  {pendingPdf && (
                    <GoldButton className="mt-2 w-full" disabled={exporting} onClick={saveReceiptAgain}>
                      {exporting ? t('preparing') : t('saveNow')}
                    </GoldButton>
                  )}
                  <p className="mt-1.5 text-[10.5px] leading-relaxed text-[#6b4e12]/80">{t('pdfHint')}</p>
                </div>
              )}
              {waNumber ? (
                <GoldButton className="w-full py-3" onClick={() => share.whatsapp(intlDigits(waNumber), waText)}>
                  {t('sendWhatsapp')}
                </GoldButton>
              ) : null}
              <GoldButton variant="dark" className="w-full" onClick={onClose}>{t('continueShopping')}</GoldButton>
            </div>
          )}
        </footer>
      </aside>
    </div>,
    SHELL(),
  )
}

function Line({ label, value, ruby }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-[#4c5c4e]">{label}</span>
      <span className={`tabular ${ruby ? 'text-[#8b1525]' : ''}`}>{value}</span>
    </div>
  )
}
