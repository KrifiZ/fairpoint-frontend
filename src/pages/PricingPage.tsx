import { PlanCards } from '../features/billing/PlanCards'
import { PRO_PRICE } from '../features/billing/billing'

const QUESTIONS = [
  ['How do I pay?', `By card, through Stripe. ${PRO_PRICE} a month, and Stripe emails the receipt. FairPoint never sees your card.`],
  ['Can I cancel?', 'Any time, from your account page. Pro keeps working until the end of the month you paid for, then you are back on Free.'],
  ['When do my arguments come back?', 'On the 1st of every month, on both plans. Court votes never count.'],
  ['What happens to my arguments if I stop paying?', 'Nothing: they all stay. Only new arguments and downloads follow the free plan again.'],
]

export default function PricingPage() {
  return (
    <main className="mx-auto flex max-w-300 flex-col gap-12 px-4 pt-11 pb-28 sm:px-6">
      <header className="flex flex-col items-center gap-4 text-center">
        <h1 className="m-0 font-logo text-[clamp(44px,6.5vw,88px)] leading-[1.05] font-normal tracking-tight">
          Pick your <span className="text-brand">plan</span>
        </h1>
        <p className="m-0 max-w-140 text-lg leading-relaxed text-muted">Start free. Go Pro when three arguments a month isn't enough.</p>
      </header>
      <PlanCards />
      <section className="mx-auto grid w-full max-w-220 gap-x-10 gap-y-6 border-t-2 border-dashed border-line pt-8 sm:grid-cols-2">
        {QUESTIONS.map(([q, a]) => (
          <div key={q} className="flex flex-col gap-1.5">
            <h2 className="m-0 text-lg font-semibold">{q}</h2>
            <p className="m-0 leading-relaxed text-muted">{a}</p>
          </div>
        ))}
      </section>
    </main>
  )
}
