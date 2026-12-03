import type { ReactNode } from 'react'
import type { Seating } from '../data/stadium'

export function SeatingBadge({ seating, className = '' }: { seating: Seating; className?: string }) {
  const map = {
    numbered: { t: 'Butaca numerada', c: 'bg-white text-navy' },
    general: { t: 'Ubicación libre', c: 'bg-celeste/15 text-celeste-2 ring-1 ring-celeste/30' },
    standing: { t: 'Popular · de pie', c: 'bg-white/10 text-white/80 ring-1 ring-white/20' },
  }[seating]
  return <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold tracking-wide ${map.c} ${className}`}>{map.t}</span>
}

export function Display({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`font-display font-bold uppercase tracking-wide ${className}`}>{children}</div>
}

export function Btn({
  children,
  onClick,
  variant = 'primary',
  disabled,
  className = '',
}: {
  children: ReactNode
  onClick?: () => void
  variant?: 'primary' | 'ghost' | 'light'
  disabled?: boolean
  className?: string
}) {
  const v = {
    primary: 'bg-naranja text-ink hover:brightness-110 shadow-[0_0_24px_rgba(255,122,46,.35)]',
    ghost: 'bg-white/5 text-white ring-1 ring-white/15 hover:bg-white/10',
    light: 'bg-celeste text-ink hover:brightness-110',
  }[variant]
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`rounded-full px-4 py-2 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-40 ${v} ${className}`}
    >
      {children}
    </button>
  )
}

/** Escudo oficial (public/escudo.png). */
export function Crest({ size = 38 }: { size?: number }) {
  return <img src="/escudo.png" width={size} height={size} alt="Escudo del Club Atlético Belgrano" className="shrink-0 drop-shadow-[0_2px_6px_rgba(0,0,0,.5)]" />
}
