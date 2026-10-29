import { useEffect, type ReactNode } from 'react'
import { Link, useLocation } from 'react-router'
import { cn } from '../shared/lib/utils'

const STAR =
  '50.0,0.0 58.7,12.0 71.7,5.0 74.3,19.5 89.1,18.8 85.1,33.1 98.7,38.9 89.0,50.0 98.7,61.1 85.1,66.9 89.1,81.2 74.3,80.5 71.7,95.0 58.7,88.0 50.0,100.0 41.3,88.0 28.3,95.0 25.7,80.5 10.9,81.2 14.9,66.9 1.3,61.1 11.0,50.0 1.3,38.9 14.9,33.1 10.9,18.8 25.7,19.5 28.3,5.0 41.3,12.0'

const pill =
  'inline-flex min-h-14.5 items-center justify-center rounded-[14px] border border-ink/12 px-6.5 font-display text-[17px] transition-transform hover:-translate-y-0.5'

function Ticks() {
  return (
    <svg width="16" height="10" viewBox="0 0 16 10" aria-label="read">
      <path d="M1 5l3 3 6-7M6 8l1 1 7-8" fill="none" stroke="#3346F0" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

/** A chat bubble: `out` is Leo (right, blue), otherwise Maya (left, pink). */
function Msg({ out, time, flagged, children }: { out?: boolean; time: string; flagged?: boolean; children: ReactNode }) {
  return (
    <div
      className={cn(
        'relative flex max-w-4/5 flex-wrap items-end justify-end gap-x-2.5 gap-y-0.5 py-1.5 pr-2.5 pl-3 text-base leading-snug shadow-[0_1px_1.5px_rgba(27,20,64,0.18)]',
        out ? 'self-end rounded-[12px_0_12px_12px] bg-[#DCE1FF]' : 'self-start rounded-[0_12px_12px_12px] bg-[#FFE0EF]',
        flagged && 'outline-[2.5px] outline-offset-3 outline-rose outline-dashed',
      )}
    >
      <span className="flex-auto">{children}</span>
      <span className="inline-flex items-center gap-1 text-[11px] whitespace-nowrap text-subtle">
        {time} {out && <Ticks />}
      </span>
    </div>
  )
}

function Hero() {
  return (
    <section className="mx-auto flex max-w-300 flex-wrap items-center gap-14 px-4 pt-12 pb-20 sm:px-6">
      <div className="flex min-w-0 flex-[1_1_460px] flex-col gap-6.5">
        <h1 className="m-0 font-display text-[clamp(54px,8vw,108px)] leading-[0.95]">
          <span className="hl">Settle it.</span>
          <br />
          <span className="text-brand">Fairly.</span>
        </h1>
        <p className="m-0 max-w-125 text-[19px] leading-relaxed text-muted">
          Bring the argument as it happened: a recording, a video, or the chat itself. FairPoint reads it back as a clean script and tells you who
          argued fairer, line by line.
        </p>
        <div className="flex flex-wrap gap-3.5">
          <Link
            to="/new"
            className={cn(pill, 'border-[#2A1FB0] bg-linear-to-b from-[#8478FF] via-brand via-55% to-[#2A1FB0] text-white shadow-[inset_0_2px_0_rgba(255,255,255,0.45),0_12px_28px_-10px_rgba(59,47,217,0.7)]')}
          >
            Start an argument
          </Link>
          <Link to="/court" className={cn(pill, 'bg-linear-to-b from-white to-[#E7E1FF] text-ink shadow-[inset_0_2px_0_#fff,0_10px_24px_-10px_rgba(59,47,217,0.45)]')}>
            See the public court
          </Link>
        </div>
        <p className="m-0 text-[15px] font-semibold text-muted">3 free arguments a month. No card needed.</p>
      </div>

      <div className="relative min-w-0 flex-[1_1_440px] pt-2.5 pb-15 sm:pr-10">
        <div aria-hidden="true" className="absolute -top-7.5 -left-10 h-75 w-85 rounded-full bg-[#FF8CC6] opacity-55 blur-[70px]" />
        <div aria-hidden="true" className="absolute right-0 bottom-0 h-80 w-90 rounded-full bg-[#8C98FF] opacity-55 blur-[70px]" />

        <figure aria-label="Example: an imported chat with the moments that decided the verdict" className="relative z-1 m-0 overflow-hidden rounded-[28px] border-[1.5px] border-ink/14 bg-white shadow-[0_0_0_6px_rgba(255,255,255,0.55),0_24px_50px_-24px_rgba(27,20,64,0.45)]">
          <div className="flex items-center gap-3 bg-ink px-4 py-3 text-white">
            <span className="flex size-10 flex-none items-center justify-center rounded-full bg-pink font-logo text-[15px] text-ink" aria-hidden="true">M</span>
            <span className="flex flex-col leading-tight">
              <span className="font-semibold">Maya</span>
              <span className="text-xs opacity-75">online · chat with Leo</span>
            </span>
            <span className="ml-auto hidden rounded-full bg-white/14 px-2.5 py-1.5 text-[11px] font-semibold tracking-[0.08em] sm:inline">IMPORTED CHAT</span>
          </div>
          <div className="flex flex-col gap-1.5 bg-[#F6F2FF] bg-[radial-gradient(rgba(59,47,217,0.10)_1.2px,transparent_1.4px)] bg-size-[18px_18px] px-3.5 pt-4 pb-5.5">
            <span className="my-1 self-center rounded-lg bg-white px-3 py-1.25 text-[11px] font-semibold tracking-[0.08em] text-subtle shadow-[0_1px_1.5px_rgba(27,20,64,0.15)]">TODAY</span>
            <Msg out time="18:40">What do you want to grab for dinner?</Msg>
            <Msg time="18:41">Anything is fine, you choose.</Msg>
            <Msg out time="18:42">Thai place down the street?</Msg>
            <Msg time="18:44">Nah, not feeling noodles.</Msg>
            <Msg out time="18:44">Mexican?</Msg>
            <Msg time="18:46" flagged>We had that on Tuesday.</Msg>
            <span className="mb-1 ml-1 self-start rounded-full border-[1.5px] border-[#FFB3DA] bg-white px-2.5 py-1 text-[11px] font-semibold tracking-[0.08em] text-rose">
              MOVING THE GOALPOSTS −1 · MAYA
            </span>
            <Msg out time="18:47">You said "anything" literally six minutes ago.</Msg>
            <span className="my-1 self-center rounded-lg bg-ink px-3 py-1.25 text-[11px] font-semibold tracking-[0.08em] text-white">CONTRADICTION DETECTED</span>
          </div>
        </figure>

        <div aria-hidden="true" className="absolute right-0 -bottom-1.5 z-3 size-42.5 rotate-10 motion-safe:animate-wobble">
          <svg width="170" height="170" viewBox="-2 -2 104 104" className="absolute inset-0 top-3.5">
            <defs>
              <linearGradient id="stamp" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor="#BDF2FF" />
                <stop offset="0.5" stopColor="#FFF2B8" />
                <stop offset="1" stopColor="#FFC6E8" />
              </linearGradient>
            </defs>
            <polygon points={STAR} fill="url(#stamp)" stroke="#1B1440" strokeWidth="2" />
          </svg>
          <div className="absolute inset-0 top-6.5 flex flex-col items-center justify-center gap-1 text-center">
            <span className="text-[11px] font-semibold tracking-[0.08em]">FAIRER</span>
            <span className="font-logo text-[19px] tracking-tight">LEO · 81%</span>
          </div>
        </div>
      </div>
    </section>
  )
}

function Bands() {
  const a = 'who listened more? ✦ who stayed on topic? ✦ who kept it respectful? ✦ the script doesn\'t take sides ✦ '
  const b = 'record ✦ upload ✦ paste the chat ✦ get the verdict ✦ audio deleted after ✦ '
  const band = 'ml-[-5%] w-[110%] overflow-hidden font-logo text-lg tracking-[0.02em] whitespace-nowrap shadow-[0_14px_30px_-16px_rgba(27,20,64,0.5)]'
  return (
    <div aria-hidden="true" className="overflow-hidden py-7">
      <div className={cn(band, 'relative z-2 -rotate-2 bg-ink text-blush')}>
        <span className="inline-block py-4 motion-safe:animate-marquee">{a.repeat(4)}</span>
      </div>
      <div className={cn(band, '-mt-3.5 rotate-[1.5deg] bg-pink text-ink')}>
        <span className="inline-block py-4 motion-safe:animate-marquee-rev">{b.repeat(4)}</span>
      </div>
    </div>
  )
}

const WAYS = [
  { n: '01', name: 'Record', mark: '#C9D0FF', color: 'text-[#3346F0]', tag: 'IN YOUR BROWSER', text: 'Hit record in the browser and just talk. We transcribe in the background while you argue, then sort out who said what when you stop.' },
  { n: '02', name: 'Upload', mark: '#FFC6E8', color: 'text-rose', tag: 'MP3 · M4A · WAV · MP4 · MOV', text: 'Already recorded it? Drop in an audio or video file and we take it from there.' },
  { n: '03', name: 'Paste chat', mark: '#C8FFE9', color: 'text-[#0E7C68]', tag: 'WHATSAPP · MESSENGER', text: 'Fought over text? Paste the conversation or upload an export. No transcription needed.' },
]

function HowItWorks() {
  return (
    <section id="how" className="scroll-mt-6 pt-20 pb-24">
      <div className="mx-auto flex max-w-300 flex-col gap-10 px-4 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 className="m-0 font-logo text-[clamp(40px,5.5vw,72px)] leading-[1.05] tracking-tight">
            Three ways <span className="text-brand">in</span>
          </h2>
          <p className="m-0 max-w-90 leading-relaxed text-muted">Exactly two people per argument. Any supported language, detected automatically.</p>
        </div>
        <ol className="m-0 flex list-none flex-col border-t-2 border-ink p-0">
          {WAYS.map((w) => (
            <li key={w.n} className="flex flex-wrap items-baseline gap-x-10 gap-y-2.5 border-b-2 border-ink px-1 py-7.5">
              <span aria-hidden="true" className={cn('w-14 flex-none font-logo text-lg', w.color)}>{w.n}</span>
              <h3 className="m-0 flex-[1_1_340px] font-logo text-[clamp(34px,5vw,62px)] font-normal leading-[1.05] tracking-tight">
                <span className="px-2" style={{ background: `linear-gradient(transparent 55%, ${w.mark} 55%, ${w.mark} 92%, transparent 92%)` }}>{w.name}</span>
              </h3>
              <div className="flex min-w-0 flex-[1_1_340px] flex-col gap-2">
                <p className="m-0 text-[17px] leading-relaxed text-muted">{w.text}</p>
                <span className={cn('text-[13px] font-semibold tracking-[0.08em]', w.color)}>{w.tag}</span>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}

const CRITERIA = [
  { name: 'On topic', color: 'text-[#BDF2FF]', text: 'Sticks to the issue instead of dragging in everything from 2019.' },
  { name: 'Listening', color: 'text-blush', text: 'Responds to what was actually said, not to what they expected to hear.' },
  { name: 'Consistency', color: 'text-[#FFF2B8]', text: "Doesn't contradict their own points halfway through." },
  { name: 'Respect', color: 'text-[#C8FFE9]', text: 'No insults, no contempt, no walking out mid-sentence.' },
]

function Criteria() {
  return (
    <section className="pb-24">
      <div className="mx-auto max-w-300 px-4 sm:px-6">
        <div className="relative flex flex-col gap-10 overflow-hidden rounded-[40px] bg-linear-160 from-[#2A1FB0] to-ink to-70% p-[clamp(28px,5vw,64px)] text-white shadow-[0_30px_60px_-30px_rgba(27,20,64,0.6)]">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-20 -right-15 size-65 rounded-full opacity-70 shadow-[0_24px_40px_-14px_rgba(59,47,217,0.5)]"
            style={{
              background:
                'radial-gradient(circle at 32% 28%,#fff 0,rgba(255,255,255,0.9) 9%,rgba(255,255,255,0) 26%),radial-gradient(circle at 50% 55%,#D6CCFF 0,#9A88FF 55%,#5C48E8 100%)',
            }}
          />
          <h2 className="relative m-0 max-w-225 font-logo text-[clamp(36px,5.5vw,76px)] font-normal leading-[1.05] tracking-tight">
            Judged on how you argue. <span className="text-blush">Not on who's right.</span>
          </h2>
          <ul className="relative m-0 grid list-none grid-cols-[repeat(auto-fit,minmax(230px,1fr))] gap-4 p-0">
            {CRITERIA.map((c, i) => (
              <li key={c.name} className="flex flex-col gap-2.5 rounded-3xl border border-white/25 bg-white/10 p-6">
                <span aria-hidden="true" className={cn('font-logo text-[44px]', c.color)}>0{i + 1}</span>
                <h3 className="m-0 font-logo text-[22px] font-normal">{c.name}</h3>
                <p className="m-0 leading-normal text-[#E3E0FF]">{c.text}</p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}

const PRIVACY = [
  'Both partners agree before anything is processed.',
  'Audio and video are deleted right after processing. Only the script and verdict stay.',
  'Going public is opt-in, and names become Partner A and Partner B.',
]

function Privacy() {
  const dash = (color: string) => <span aria-hidden="true" className={cn('mt-3 h-0.75 w-4.5 flex-none', color)} />
  return (
    <section className="pb-24">
      <div className="mx-auto flex max-w-300 flex-wrap items-center gap-12 px-4 sm:px-6">
        <div className="flex min-w-0 flex-[1_1_320px] flex-col gap-4.5">
          <h2 className="m-0 font-logo text-[clamp(40px,5vw,66px)] font-normal leading-[1.05] tracking-tight">
            Private <span className="text-brand">by default</span>
          </h2>
          <p className="m-0 text-[17px] leading-relaxed text-muted">It's your relationship. The recording only exists long enough to become a script.</p>
        </div>
        <div className="min-w-0 flex-[1_1_520px] rounded-[28px] border-[1.5px] border-ink/14 bg-white shadow-[0_0_0_6px_rgba(255,255,255,0.55),0_18px_40px_-22px_rgba(59,47,217,0.45)]">
          <span className="relative mt-[-15px] mb-[-6px] ml-5.5 block w-max rounded-full bg-ink px-3.5 py-1.5 font-logo text-[11px] tracking-[0.06em] text-white uppercase">
            privacy
          </span>
          <ul className="m-0 flex list-none flex-col gap-4 p-6.5 text-[17px] leading-normal">
            {PRIVACY.map((t) => (
              <li key={t} className="flex items-start gap-3.5">{dash('bg-brand')}{t}</li>
            ))}
            <li className="flex items-start gap-3.5">
              {dash('bg-rose')}If an argument shows signs of abuse or threats, there's no winner. We show support resources instead.
            </li>
          </ul>
        </div>
      </div>
    </section>
  )
}

function Plan({ dark, name, note, price, features, cta }: { dark?: boolean; name: string; note: ReactNode; price: string; features: string[]; cta: ReactNode }) {
  return (
    <div className={cn('flex flex-col overflow-hidden rounded-[28px] border-2 border-ink', dark ? 'bg-ink text-white' : 'bg-white')}>
      <div className="flex flex-col gap-3.5 px-7.5 pt-7.5 pb-6">
        <div className="flex items-center justify-between gap-3">
          <h3 className="m-0 font-logo text-base font-normal">{name}</h3>
          {note}
        </div>
        <div className="flex items-baseline gap-2">
          <span className={cn('font-display leading-none', dark ? 'text-[52px]' : 'text-[68px]')}>{price}</span>
          <span className={cn('text-[15px]', dark ? 'text-[#CFCBF0]' : 'text-subtle')}>/ month</span>
        </div>
      </div>
      <ul className={cn('m-0 flex flex-1 list-none flex-col gap-3 border-t-2 border-dashed px-7.5 py-6', dark ? 'border-white/40' : 'border-ink')}>
        {features.map((f) => (
          <li key={f} className="flex items-start gap-3">
            <span aria-hidden="true" className={cn('mt-2.75 h-0.5 w-3.5 flex-none', dark ? 'bg-pink' : 'bg-brand')} />
            {f}
          </li>
        ))}
      </ul>
      {cta}
    </div>
  )
}

function Pricing() {
  const cta = 'mx-7.5 mb-7.5 flex min-h-13.5 items-center justify-center rounded-[14px] font-display text-lg transition-transform hover:-translate-y-0.5'
  return (
    <section id="pricing" className="scroll-mt-6 pb-28">
      <div className="mx-auto flex max-w-300 flex-col gap-10 px-4 sm:px-6">
        <h2 className="m-0 text-center font-logo text-[clamp(40px,5.5vw,72px)] font-normal leading-[1.05] tracking-tight">
          Pick your <span className="text-brand">plan</span>
        </h2>
        <div className="mx-auto grid w-full max-w-220 grid-cols-[repeat(auto-fit,minmax(min(300px,100%),1fr))] gap-6">
          <Plan
            name="Free"
            note={<span className="text-sm text-subtle">for trying it out</span>}
            price="$0"
            features={['3 arguments a month', 'Record, upload or paste a chat', 'Full script and verdict', 'Post to the public court']}
            cta={<Link to="/register" className={cn(cta, 'border-2 border-ink text-ink')}>Start free</Link>}
          />
          {/* ponytail: price and limit are still open in the design ([PRICE], [PRO LIMIT]). */}
          <Plan
            dark
            name="Pro"
            note={<span className="rounded-full bg-pink px-3 py-1 text-[13px] font-semibold text-ink">for frequent flyers</span>}
            price="[PRICE]"
            features={['[LIMIT] arguments a month', 'Longer recordings', 'Argument history and trends', 'Download scripts as PDF']}
            cta={<Link to="/pricing" className={cn(cta, 'bg-pink text-ink')}>Go Pro</Link>}
          />
        </div>
      </div>
    </section>
  )
}

function Footer() {
  return (
    <footer className="pb-10">
      <div className="mx-auto max-w-300 px-4 sm:px-6">
        <div className="flex flex-col gap-9 rounded-[40px] bg-ink p-[clamp(28px,5vw,56px)] text-white">
          <p className="m-0 font-logo text-[clamp(36px,7vw,92px)] leading-none tracking-tight">
            argue <span className="text-blush">better.</span>
          </p>
          <div className="flex flex-wrap justify-between gap-4 text-[15px]">
            <nav aria-label="Footer" className="flex flex-wrap gap-6">
              <Link to="/terms#privacy" className="text-white underline">Privacy</Link>
              <Link to="/terms" className="text-white underline">Terms</Link>
            </nav>
            <span className="text-[#CFCBF0]">© {new Date().getFullYear()} FairPoint</span>
          </div>
        </div>
      </div>
    </footer>
  )
}

export default function HomePage() {
  const { hash } = useLocation()

  // The navbar's /#how and /#pricing links: scroll once the section is rendered.
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: 'smooth' })
  }, [hash])

  return (
    <>
      <main>
        <Hero />
        <Bands />
        <HowItWorks />
        <Criteria />
        <Privacy />
        <Pricing />
      </main>
      <Footer />
    </>
  )
}
