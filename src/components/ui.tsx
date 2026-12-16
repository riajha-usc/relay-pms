import type { ReactNode } from 'react'

export const money = (n: number) => `$${Math.round(n).toLocaleString()}`
export const cx = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(' ')

export function Card({ title, right, children, className }: { title?: ReactNode; right?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cx('rounded-xl border border-slate-200 bg-white shadow-sm', className)}>
      {title && (
        <header className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
          <h2 className="text-sm font-semibold text-slate-700">{title}</h2>
          {right}
        </header>
      )}
      <div className="p-4">{children}</div>
    </section>
  )
}

const TONES: Record<string, string> = {
  green: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  red: 'bg-rose-50 text-rose-700 ring-rose-200',
  amber: 'bg-amber-50 text-amber-800 ring-amber-200',
  blue: 'bg-sky-50 text-sky-700 ring-sky-200',
  slate: 'bg-slate-100 text-slate-600 ring-slate-200',
  teal: 'bg-teal-50 text-teal-700 ring-teal-200',
}

export function Badge({ tone = 'slate', children }: { tone?: keyof typeof TONES; children: ReactNode }) {
  return <span className={cx('inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset', TONES[tone])}>{children}</span>
}

export function Stat({ label, value, hint, tone }: { label: string; value: ReactNode; hint?: string; tone?: 'good' | 'bad' }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</div>
      <div className={cx('mt-1 text-2xl font-semibold', tone === 'good' && 'text-emerald-700', tone === 'bad' && 'text-rose-700')}>{value}</div>
      {hint && <div className="mt-1 text-xs text-slate-500">{hint}</div>}
    </div>
  )
}

export function Button({ children, onClick, kind = 'primary', small, disabled }: { children: ReactNode; onClick?: () => void; kind?: 'primary' | 'ghost' | 'danger'; small?: boolean; disabled?: boolean }) {
  const base = 'inline-flex items-center gap-1 rounded-lg font-medium transition disabled:opacity-50'
  const size = small ? 'px-2.5 py-1 text-xs' : 'px-3.5 py-2 text-sm'
  const look = {
    primary: 'bg-teal-600 text-white hover:bg-teal-700',
    ghost: 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50',
    danger: 'border border-rose-200 bg-white text-rose-700 hover:bg-rose-50',
  }[kind]
  return <button type="button" disabled={disabled} onClick={onClick} className={cx(base, size, look)}>{children}</button>
}

export const STATUS_TONE: Record<string, keyof typeof TONES> = {
  scheduled: 'slate', confirmed: 'blue', 'checked-in': 'teal', completed: 'green', 'no-show': 'red', cancelled: 'amber',
  draft: 'slate', scrubbed: 'blue', submitted: 'amber', paid: 'green', denied: 'red', appealed: 'teal',
  verified: 'green', inactive: 'red', unknown: 'amber', 'needs-auth': 'red',
  high: 'red', medium: 'amber', low: 'slate', active: 'green', pending: 'amber', expired: 'red',
}
