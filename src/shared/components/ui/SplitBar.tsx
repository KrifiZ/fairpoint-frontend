/** Two people's shares as one bar: A solid blue, B striped pink. */
export function SplitBar({ a, b, nameA, nameB }: { a: number; b: number; nameA: string; nameB: string }) {
  return (
    <div className="flex h-19 overflow-hidden rounded-[14px] border-[1.5px] border-ink" role="img" aria-label={`${nameA} ${a}%, ${nameB} ${b}%`}>
      <div className="flex min-w-fit items-center justify-between gap-3 bg-[#3346F0] px-6 font-display text-white" style={{ width: `${a}%` }}>
        <span className="truncate text-[clamp(18px,2.4vw,30px)]">{nameA}</span>
        <span className="text-[clamp(18px,2.4vw,30px)]">{a}%</span>
      </div>
      <div className="flex min-w-0 flex-1 items-center justify-center gap-2.5 bg-[repeating-linear-gradient(-45deg,#FF6FB5_0_10px,#FF8CC6_10px_20px)] px-2.5 font-display text-[clamp(16px,2vw,22px)] text-ink">
        <span className="truncate">{nameB} {b}%</span>
      </div>
    </div>
  )
}
