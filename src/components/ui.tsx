import type { ReactNode } from 'react'

export const money = (n: number) => `$${Math.round(n).toLocaleString()}`
export const cx = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(' ')

/** Grouped-list style card: cell background, hairline separator, 14px radius, no shadow. */
export function Card({ title, right, children, className }: { title?: ReactNode; right?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cx('card rounded-md border border-separator bg-cell', className)}>
      {title && (
        <header className="flex items-center justify-between border-b border-separator px-4 py-3">
          <h2 className="text-[15px] font-semibold text-label">{title}</h2>
          {right}
        </header>
      )}
      <div className="p-4">{children}</div>
    </section>
  )
}

export type Tone = 'green' | 'red' | 'amber' | 'blue' | 'slate' | 'teal'
const TONE_VAR: Record<Tone, string> = { green: 'green', red: 'red', amber: 'orange', blue: 'blue', slate: 'gray', teal: 'blue' }

/** Status badge: color is always paired with the text, never the only carrier of meaning. */
export function Badge({ tone = 'slate', children }: { tone?: Tone; children: ReactNode }) {
  const v = TONE_VAR[tone]
  return (
    <span className="inline-flex items-center rounded-full px-2 py-0.5 text-[12px] font-medium" style={{ color: `var(--${v}-text)`, background: `var(--${v}-bg)` }}>
      {children}
    </span>
  )
}

/** Quiet status: a colored dot beside plain text. Use in dense rows where a pill per cell is noise. */
export function Dot({ tone = 'slate', children }: { tone?: Tone; children: ReactNode }) {
  const v = TONE_VAR[tone]
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-[13px] text-label-2">
      <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: `var(--${v}-dot)` }} />
      {children}
    </span>
  )
}

const STAT_TINT: Record<string, string> = { good: 'var(--green-bg)', bad: 'var(--red-bg)', info: 'var(--blue-bg)', warm: 'var(--accent-tint)' }
const STAT_INK: Record<string, string> = { good: 'var(--green-text)', bad: 'var(--red-text)', info: 'var(--blue-text)', warm: 'var(--accent-text)' }

/** Stat tile: tinted icon disc, large tabular figure, one-line hint. */
export function Stat({ label, value, hint, tone, icon }: { label: string; value: ReactNode; hint?: string; tone?: 'good' | 'bad' | 'info' | 'warm'; icon?: ReactNode }) {
  return (
    <div className="card flex items-start gap-3 rounded-md border border-separator bg-cell p-4">
      {icon && <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full" style={{ background: STAT_TINT[tone ?? 'info'], color: STAT_INK[tone ?? 'info'] }}>{icon}</span>}
      <div className="min-w-0">
        <div className="text-[13px] text-label-2">{label}</div>
        <div className="mt-0.5 text-[26px] font-bold leading-8 tracking-tight tabular-nums text-label">{value}</div>
        {hint && <div className="truncate text-[13px] text-label-3">{hint}</div>}
      </div>
    </div>
  )
}

const HUES = ['var(--c1)', 'var(--c2)', 'var(--c3)', 'var(--c4)', 'var(--c5)', 'var(--c6)', 'var(--c7)']
export const hue = (key: string) => HUES[[...key].reduce((n, ch) => n + ch.charCodeAt(0), 0) % HUES.length]

/** Initials avatar with a stable colour per name. */
export function Avatar({ name, size = 32 }: { name: string; size?: number }) {
  const initials = name.replace(/,.*$/, '').replace(/^Dr\. /, '').split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase()
  return (
    <span className="inline-flex shrink-0 items-center justify-center rounded-full font-semibold text-white" style={{ width: size, height: size, fontSize: size * 0.38, background: hue(name) }} aria-hidden="true">{initials}</span>
  )
}

/**
 * Button styles follow the HIG: `prominent` (filled) is reserved for the one key
 * action in a view; `tinted` marks the preferred choice inside a list row; `plain`
 * is secondary; `destructive` is red text. Minimum 28px hit target (macOS default).
 */
export function Button({ children, onClick, kind = 'tinted', small, disabled }: { children: ReactNode; onClick?: () => void; kind?: 'prominent' | 'tinted' | 'plain' | 'destructive'; small?: boolean; disabled?: boolean }) {
  const base = 'inline-flex items-center justify-center gap-1 rounded-sm font-medium transition-colors duration-200 ease-apple disabled:opacity-40'
  const size = small ? 'min-h-7 px-2.5 text-[13px]' : 'min-h-8 px-3.5 text-[15px]'
  const look = {
    prominent: 'bg-accent-fill text-white hover:brightness-110',
    tinted: 'bg-accent-tint text-accent-text hover:brightness-95',
    plain: 'bg-fill text-label hover:brightness-95',
    destructive: 'bg-transparent hover:bg-fill',
  }[kind]
  return (
    <button type="button" disabled={disabled} onClick={onClick} className={cx(base, size, look)} style={kind === 'destructive' ? { color: 'var(--red-text)' } : undefined}>{children}</button>
  )
}

/** Segmented control for 2 to 5 equal choices. */
export function Segmented<T extends string>({ value, options, onChange }: { value: T; options: readonly T[]; onChange: (v: T) => void }) {
  return (
    <div role="tablist" className="inline-flex rounded-sm bg-fill p-0.5">
      {options.map((o) => (
        <button key={o} role="tab" aria-selected={value === o} onClick={() => onChange(o)}
          className={cx('min-h-7 rounded-[8px] px-3 text-[13px] font-medium capitalize transition-colors duration-200 ease-apple', value === o ? 'bg-cell text-label shadow-[0_1px_2px_rgba(0,0,0,0.12)]' : 'text-label-2 hover:text-label')}>
          {o}
        </button>
      ))}
    </div>
  )
}

export const Select = ({ value, onChange, children }: { value: string; onChange: (v: string) => void; children: ReactNode }) => (
  <select value={value} onChange={(e) => onChange(e.target.value)} className="min-h-8 rounded-sm border border-separator bg-cell px-3 text-[13px] text-label">{children}</select>
)

export const STATUS_TONE: Record<string, Tone> = {
  scheduled: 'slate', confirmed: 'blue', 'checked-in': 'teal', completed: 'green', 'no-show': 'red', cancelled: 'amber',
  draft: 'slate', scrubbed: 'blue', submitted: 'amber', paid: 'green', denied: 'red', appealed: 'teal',
  verified: 'green', inactive: 'red', unknown: 'amber', 'needs-auth': 'red',
  high: 'red', medium: 'amber', low: 'slate', active: 'green', pending: 'amber', expired: 'red',
}
