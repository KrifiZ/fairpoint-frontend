import { useEffect } from 'react'
import { Link, useParams } from 'react-router'
import { useArgument, formatDate } from '../features/arguments/useArgument'
import { useMe } from '../features/auth/useMe'

/**
 * Pro's PDF: the script laid out for paper, and the print dialog opened, where "Save as PDF" makes the file.
 * The browser does the PDF, so Polish letters and the page layout need nothing on the server.
 */
export default function PrintScriptPage() {
  const { id = '' } = useParams()
  const me = useMe().data
  const { data: arg } = useArgument(id)
  const ready = !!arg?.script && !!arg.verdict && me?.plan === 'Pro'

  useEffect(() => {
    if (!ready) return
    const t = setTimeout(() => window.print(), 400) // let the fonts settle first
    return () => clearTimeout(t)
  }, [ready])

  if (me && me.plan !== 'Pro')
    return <main className="p-10">Script downloads are part of Pro. <Link to="/pricing" className="font-semibold text-brand">See Pro</Link></main>
  if (!arg?.script || !arg.summary || !arg.verdict) return <main className="p-10 text-muted">Loading…</main>

  const name = (s: 'A' | 'B') => (s === 'A' ? arg.speakerAName : arg.speakerBName)
  const { a, b, draw } = arg.verdict.winRate
  return (
    <main className="mx-auto flex max-w-180 flex-col gap-7 bg-white px-10 py-12 text-ink print:max-w-none print:p-0">
      <header className="flex flex-col gap-1 border-b-2 border-ink pb-4">
        <span className="text-xs font-semibold tracking-[0.08em] text-subtle uppercase">FairPoint · {formatDate(arg.createdAt)}</span>
        <h1 className="m-0 font-display text-4xl font-normal">{arg.title ?? `${arg.speakerAName} vs ${arg.speakerBName}`}</h1>
      </header>
      <section className="flex flex-col gap-1.5">
        <h2 className="m-0 text-sm font-semibold tracking-[0.08em] uppercase">Summary</h2>
        <p className="m-0">{arg.summary.topic}</p>
        <p className="m-0"><b>{arg.speakerAName}:</b> {arg.summary.positionA}</p>
        <p className="m-0"><b>{arg.speakerBName}:</b> {arg.summary.positionB}</p>
      </section>
      <section className="flex flex-col gap-2">
        <h2 className="m-0 text-sm font-semibold tracking-[0.08em] uppercase">Script</h2>
        <ol className="m-0 flex list-none flex-col gap-2 p-0">
          {arg.script.map((l, i) => (
            <li key={i} className="grid grid-cols-[110px_minmax(0,1fr)] gap-3 break-inside-avoid">
              <b className="text-sm">{name(l.speaker)}</b>
              <span>{l.text}</span>
            </li>
          ))}
        </ol>
      </section>
      <section className="flex flex-col gap-1.5 border-t-2 border-ink pt-4">
        <h2 className="m-0 text-sm font-semibold tracking-[0.08em] uppercase">Verdict</h2>
        <p className="m-0 text-lg">
          {draw ? 'A draw' : `${a > b ? arg.speakerAName : arg.speakerBName} argued fairer`}: {arg.speakerAName} {a}%, {arg.speakerBName} {b}%.
        </p>
      </section>
      <button type="button" className="btn btn-go self-start print:hidden" onClick={() => window.print()}>Save as PDF</button>
    </main>
  )
}
