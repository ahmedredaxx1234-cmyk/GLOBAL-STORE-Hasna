import { useState } from 'react'
import { discountPercent, fmtMoney, num } from '../store'

export function ProductImage({ src, alt, className = '', rounded = '' }) {
  const [state, setState] = useState(src ? 'loading' : 'error')
  if (!src || state === 'error') {
    return (
      <div className={`${className} grid place-items-center bg-gradient-to-br from-[#fff9f0] via-[#e2d7c0] to-[#d6c9ab] ${rounded}`}>
        <span className="font-display text-xs uppercase tracking-[0.3em] text-[#8f7220]/70">{alt?.slice(0, 2) || 'GS'}</span>
      </div>
    )
  }
  return (
    <div className={`${className} relative overflow-hidden bg-[#fff9f0] ${rounded}`}>
      {state === 'loading' && (
        <div className="absolute inset-0 animate-pulse bg-gradient-to-br from-[#fff9f0] to-[#e0d5bc]" />
      )}
      <img
        src={src}
        alt={alt}
        loading="lazy"
        onLoad={() => setState('ok')}
        onError={() => setState('error')}
        className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.05]"
      />
    </div>
  )
}

/**
 * Marketplace-style product tile.
 * variant 'grid' fills its column; 'rail' is a fixed width card for horizontal rows.
 */
export default function ProductCard({ product, onAdd, onOpen, t, lang, currency, width, variant = 'grid' }) {
  const pct = discountPercent(product.oldPrice, product.price)
  const name = lang === 'ar' ? product.name : product.nameEn || product.name
  const hasStock = product.stock !== undefined && product.stock !== null && product.stock !== ''
  const out = hasStock && num(product.stock) === 0
  const low = hasStock && !out && num(product.stock) <= 3
  const sold = num(product.sold)
  const added = product.__justAdded

  const box = width || (variant === 'rail' ? 'w-[158px] sm:w-[188px] lg:w-[215px]' : 'w-full')

  return (
    <article
      className={`${box} snap-card group relative flex flex-col overflow-hidden rounded-xl border border-[#d4af37]/25 bg-[#fff9f0] shadow-[0_8px_22px_-20px_rgba(38,58,43,0.7)] transition duration-300 hover:-translate-y-0.5 hover:border-[#d4af37]/70 hover:shadow-[0_18px_36px_-24px_rgba(38,58,43,0.55)]`}
    >
      <button onClick={() => onOpen(product)} className="relative block w-full text-start" aria-label={t('viewDetails')}>
        <ProductImage src={product.image} alt={name} className="aspect-square w-full" />
        {pct > 0 && (
          <span className="absolute start-0 top-2 rounded-e-full bg-[#8b1525] px-2 py-1 text-[10.5px] font-extrabold tracking-wide text-white shadow-md">
            -{pct}%
          </span>
        )}
        {low && (
          <span className="absolute start-2 bottom-2 rounded-full bg-[#263a2b]/90 px-2 py-0.5 text-[10px] font-bold text-[#e9d08a]">
            {t('almostGone')}
          </span>
        )}
        {out && (
          <span className="absolute inset-x-0 bottom-0 bg-[#263a2b]/85 py-1 text-center text-[10.5px] font-bold uppercase tracking-widest text-[#e9d08a]">
            {t('outOfStock')}
          </span>
        )}
      </button>

      <div className="flex flex-1 flex-col px-2.5 pb-2.5 pt-2">
        <button onClick={() => onOpen(product)} className="line-clamp-2 min-h-[34px] text-start text-[13px] leading-snug text-[#3f5145]">
          {name}
        </button>

        <div className="mt-1.5 flex items-baseline gap-1.5">
          <span className="font-num text-[16px] font-extrabold text-[#8b1525]">{fmtMoney(product.price, currency)}</span>
          {num(product.oldPrice) > num(product.price) && (
            <span className="font-num text-[11px] text-[#a8b3a2] line-through">{fmtMoney(product.oldPrice, currency)}</span>
          )}
        </div>

        <div className="mt-1 flex items-center justify-between gap-2 text-[10.5px] text-[#78856d]">
          <span className="truncate">
            {sold > 0 ? `${sold} ${t('sold')}` : (product.category || t('all'))}
          </span>
          <span className="font-mono text-[9.5px] text-[#b3bdaa]">{product.code}</span>
        </div>

        <div className="mt-auto flex items-center justify-between gap-2 pt-2">
          <span
            className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
              out ? 'bg-[#8b1525]/10 text-[#8b1525]' : 'bg-[#263a2b]/10 text-[#4c6b55]'
            }`}
          >
            {out ? t('outOfStock') : t('inStock')}
          </span>
          <button
            onClick={() => onAdd(product)}
            disabled={out}
            aria-label={t('addToCart')}
            className={`grid h-8 w-8 shrink-0 place-items-center rounded-full text-[15px] font-bold transition active:scale-95 disabled:opacity-40 ${
              added
                ? 'bg-[#263a2b] text-[#e9d08a]'
                : 'bg-gradient-to-br from-[#e3c766] to-[#d4af37] text-[#263a2b] hover:brightness-105'
            }`}
          >
            {added ? '✓' : '+'}
          </button>
        </div>
      </div>
    </article>
  )
}
