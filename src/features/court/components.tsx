import type { ComponentProps, ReactNode } from 'react'
import type { ReasonShare, ScriptLine, Split } from '../../shared/types/api'
import { REASONS } from './court'

const RULES = 'one account, one vote  /  names are hidden  /  the AI verdict unlocks after you vote  /  judge the arguing, not the people  /  everyone here agreed to post  /  '

/** The court's running strip of house rules. Decoration: the same rules are spelled out on the docket. */
export function Band() {
  return (
    <div aria-hidden="true" className="overflow-hidden bg-ink font-logo text-[15px] tracking-[0.02em] whitespace-pre text-blush">
      <span className="inline-block py-3.5 motion-safe:animate-marquee">{RULES.repeat(4)}</span>
    </div>
  )
}

export function Chip({ on, className = '', ...props }: ComponentProps<'button'> & { on?: boolean }) {
  return (
    <button
      type="button"
      className={`inline-flex min-h-9.5 cursor-pointer items-center gap-1.5 rounded-[10px] border-[1.5px] px-3.5 text-sm font-semibold ${
        on ? 'border-ink bg-ink text-white' : 'border-line bg-white text-ink'
      } ${className}`}
      {...props}
    />
  )
}

export function Cap({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <span className={`text-xs font-semibold tracking-[0.08em] text-subtle uppercase ${className}`}>{children}</span>
}

/** The docket's small split bar. Without a split it is the dashed "vote to see" placeholder. */
export function MiniSplit({ split }: { split: Split | null }) {
  if (!split)
    return <span aria-hidden="true" className="block h-3.5 rounded-[4px] border border-dashed border-[#A99BFF] bg-[#F7F4FF]" />
  return (
    <span aria-hidden="true" className="flex h-3.5 overflow-hidden rounded-[4px] border border-ink">
      <span className="bg-[#3346F0]" style={{ width: `${split.aPct}%` }} />
      <span className="flex-1 bg-[repeating-linear-gradient(-45deg,#FF6FB5_0_10px,#FF8CC6_10px_20px)]" />
    </span>
  )
}

/** The anonymised script as a chat: Partner A on the left, B on the right. */
export function Script({ lines }: { lines: ScriptLine[] }) {
  return (
    <ol className="m-0 flex list-none flex-col gap-3.5 p-0" aria-label="Script">
      {lines.map((l, i) => (
        <li key={i} className={`flex max-w-[78%] flex-col gap-1 ${l.speaker === 'A' ? 'self-start' : 'self-end text-right'}`}>
          <span className="text-[11px] font-semibold tracking-[0.08em]" style={{ color: l.speaker === 'A' ? '#3346F0' : '#B0145F' }}>
            PARTNER {l.speaker}
          </span>
          <p
            className={`m-0 px-3.5 py-2.5 text-left text-base leading-[1.45] shadow-[0_1px_1.5px_rgba(27,20,64,0.15)] ${
              l.speaker === 'A' ? 'rounded-[4px_14px_14px_14px] bg-[#DCE1FF]' : 'rounded-[14px_4px_14px_14px] bg-[#FFE0EF]'
            }`}
          >
            {l.text}
          </p>
        </li>
      ))}
    </ol>
  )
}

/**
 * Why people voted: the share of voters who picked each reason. One series, so one color, and every bar
 * carries its own number. They could pick several, so the shares add up to more than 100%.
 */
export function ReasonBars({ reasons, votes }: { reasons: ReasonShare[]; votes: number }) {
  if (votes === 0) return <p className="m-0 text-muted">No votes yet.</p>
  return (
    <ul className="m-0 flex list-none flex-col gap-3 p-0">
      {reasons.map((r) => (
        <li key={r.reason} className="grid grid-cols-[120px_minmax(0,1fr)_48px] items-center gap-3" title={`${REASONS[r.reason]}: ${r.pct}% of voters`}>
          <span className="font-semibold">{REASONS[r.reason] ?? r.reason}</span>
          <span className="h-3.5 overflow-hidden rounded-[4px] bg-[#EEEAFB]">
            <span className="block h-full rounded-[4px] bg-brand" style={{ width: `${r.pct}%` }} />
          </span>
          <span className="text-right text-sm font-semibold">{r.pct}%</span>
        </li>
      ))}
    </ul>
  )
}

export function Stat({ label, value, sub }: { label: string; value: ReactNode; sub?: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5 rounded-[18px] border-[1.5px] border-line bg-white p-5">
      <Cap>{label}</Cap>
      <span className="font-display text-[40px] leading-none">{value}</span>
      {sub && <span className="text-sm text-subtle">{sub}</span>}
    </div>
  )
}
