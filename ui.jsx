import { createPortal } from 'react-dom'

const SHELL = () => document.getElementById('app-shell') || document.body

export function Modal({ open, onClose, children, wide = false, dark = false }) {
  if (!open) return null
  return createPortal(
    <div
      className="fixed inset-0 z-[60] flex items-end md:items-center justify-center bg-black/65 backdrop-blur-[3px]"
      style={{ height: 'var(--visual-height, 100dvh)' }}
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={[
          'w-full overflow-y-auto rise font-ar',
          wide ? 'max-w-3xl' : 'max-w-lg',
          'rounded-t-[1.75rem] md:rounded-2xl',
          dark ? 'bg-[#263a2b] text-[#f4ebdd]' : 'bg-[#f4ebdd] text-[#263a2b]',
          'border border-[#d4af37]/30 shadow-[0_-20px_60px_rgba(0,0,0,0.5)]',
        ].join(' ')}
        style={{ maxHeight: 'calc(var(--visual-height, 100dvh) - 1.5rem)' }}
      >
        {children}
      </div>
    </div>,
    SHELL(),
  )
}

export function Logo({ size = 'md' }) {
  const box = size === 'sm' ? 'h-11 w-11 text-[15px]' : size === 'lg' ? 'h-20 w-20 text-3xl' : 'h-14 w-14 text-xl'
  return (
    <div className={`${box} shrink-0 grid place-items-center rounded-full border border-[#d4af37]/60 bg-[#263a2b]`}>
      <span className="font-display track-latin gold-text tracking-[0.14em] leading-none">GS</span>
    </div>
  )
}

export function Field({ label, children, hint, required }) {
  return (
    <label className="block">
      <span className="block mb-1.5 text-[13px] font-semibold text-[#3f5145]">
        {label} {required && <span className="text-[#8b1525]">*</span>}
      </span>
      {children}
      {hint && <span className="mt-1 block text-[11.5px] text-[#6e7a63]">{hint}</span>}
    </label>
  )
}

const inputBase =
  'w-full rounded-xl border border-[#d4af37]/35 bg-[#fff9f0] px-3.5 py-2.5 text-[15px] text-[#263a2b] outline-none transition focus:border-[#d4af37] focus:ring-2 focus:ring-[#d4af37]/25 placeholder:text-[#a8b3a2]'

export function TextInput(props) {
  return <input {...props} className={`${inputBase} ${props.className || ''}`} />
}

export function TextArea(props) {
  return <textarea {...props} className={`${inputBase} min-h-[84px] resize-y ${props.className || ''}`} />
}

export function Select(props) {
  return <select {...props} className={`${inputBase} ${props.className || ''}`} />
}

export function GoldButton({ children, className = '', variant = 'solid', ...rest }) {
  const styles = {
    solid:
      'bg-gradient-to-r from-[#d8b94e] via-[#f0de9e] to-[#d4af37] text-[#263a2b] hover:brightness-105 shadow-[0_10px_28px_-14px_rgba(212,175,55,0.9)]',
    outline: 'border border-[#d4af37]/60 text-[#8f7220] hover:bg-[#d4af37]/10 bg-[#fff9f0]/70',
    dark: 'bg-[#263a2b] text-[#e9d08a] border border-[#d4af37]/40 hover:bg-[#31483a]',
    danger: 'bg-[#8b1525] text-white hover:brightness-110',
  }
  return (
    <button
      {...rest}
      className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-[14px] font-bold tracking-wide transition disabled:opacity-50 disabled:cursor-not-allowed ${styles[variant]} ${className}`}
    >
      {children}
    </button>
  )
}

export function StatusPill({ status, label, className = '' }) {
  const tones = {
    new: 'bg-[#d4af37]/20 text-[#8f7220] border-[#d4af37]/60',
    pending: 'bg-amber-100 text-amber-800 border-amber-300',
    processing: 'bg-sky-100 text-sky-800 border-sky-300',
    shipped: 'bg-indigo-100 text-indigo-800 border-indigo-300',
    completed: 'bg-emerald-100 text-emerald-800 border-emerald-300',
    cancelled: 'bg-[#8b1525]/10 text-[#8b1525] border-[#8b1525]/40',
  }
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-1 text-[11.5px] font-bold ${tones[status] || tones.pending} ${className}`}>
      {label}
    </span>
  )
}

export function SectionHead({ title, eyebrow, action, dark = false }) {
  return (
    <div className="mb-4 flex items-end justify-between gap-4">
      <div>
        {eyebrow && (
          <div className={`mb-1 text-[11px] font-bold uppercase tracking-[0.28em] ${dark ? 'text-[#d4af37]' : 'text-[#8f7220]'}`}>
            {eyebrow}
          </div>
        )}
        <h2 className={`font-display text-[22px] leading-tight sm:text-[26px] ${dark ? 'text-[#f4ebdd]' : 'text-[#263a2b]'}`}>
          {title}
        </h2>
      </div>
      {action}
    </div>
  )
}

export function EmptyState({ title, hint, icon = '✧', action }) {
  return (
    <div className="rounded-2xl border border-dashed border-[#d4af37]/45 bg-[#fff9f0]/60 px-6 py-12 text-center">
      <div className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-full border border-[#d4af37]/50 text-xl text-[#8f7220]">
        {icon}
      </div>
      <p className="font-display text-[19px] text-[#263a2b]">{title}</p>
      {hint && <p className="mx-auto mt-1.5 max-w-md text-[13.5px] leading-relaxed text-[#6e7a63]">{hint}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

export function Spinner({ label }) {
  return (
    <div className="flex items-center justify-center gap-3 py-14 text-[13px] text-[#8f7220]">
      <span className="h-4 w-4 animate-spin rounded-full border-2 border-[#d4af37]/30 border-t-[#d4af37]" />
      {label || ''}
    </div>
  )
}
