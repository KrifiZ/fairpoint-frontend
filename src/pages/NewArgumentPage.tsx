import { useRef, useState, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '../shared/utils/api/client'
import type { ArgumentCreated, ChatMessage, ParsedChat, Usage } from '../shared/types/api'
import { Check, Field, FormError, Input } from '../features/auth/components'
import { ACCEPT, MAX_MB, MAX_MINUTES, minutesOf, uploadFile } from '../features/arguments/upload'
import { RecordPanel } from '../features/arguments/RecordPanel'

const LANGUAGES = [
  ['auto', 'Auto-detect'],
  ['en', 'English'],
  ['pl', 'Polski'],
  ['de', 'Deutsch'],
  ['es', 'Español'],
] as const

const TABS = [
  { id: 'record', label: 'Record', ready: true },
  { id: 'upload', label: 'Upload', ready: true },
  { id: 'paste', label: 'Paste chat', ready: true },
] as const
type Tab = (typeof TABS)[number]['id']

export default function NewArgumentPage() {
  const navigate = useNavigate()
  const qc = useQueryClient()
  const file = useRef<HTMLInputElement>(null)
  const [tab, setTab] = useState<Tab>('paste')
  const [media, setMedia] = useState<{ file: File; minutes: number | null } | null>(null)
  const [mediaError, setMediaError] = useState<string | null>(null)
  const [progress, setProgress] = useState<number | null>(null)
  // Set once the argument exists, so trying again after a failed upload resumes it instead of using up another one.
  const [uploadId, setUploadId] = useState<string | null>(null)
  const [text, setText] = useState('')
  const [chat, setChat] = useState<ParsedChat | null>(null)
  // For a chat without names: the two names and who wrote each line.
  const [names, setNames] = useState(['', ''])
  const [who, setWho] = useState<(0 | 1 | null)[]>([])
  const [title, setTitle] = useState('')
  const [language, setLanguage] = useState('auto')
  const [consent, setConsent] = useState(false)
  const [emailWhenDone, setEmailWhenDone] = useState(true)
  const [postAfterVerdict, setPostAfterVerdict] = useState(false)

  const usage = useQuery({ queryKey: ['usage'], queryFn: () => api<Usage>('/me/usage') }).data
  const usedUp = usage?.limit != null && usage.used >= usage.limit

  const parse = useMutation({
    mutationFn: (form: FormData) => api<ParsedChat>('/arguments/parse-chat', { method: 'POST', body: form }),
    onSuccess: (parsed) => {
      setChat(parsed)
      setWho(parsed.messages.map(() => null))
    },
  })
  const read = (field: 'text' | 'file', value: string | File) => {
    const form = new FormData()
    form.append(field, value)
    parse.mutate(form)
  }

  // The list the API gets: as read, or with the names the user gave each line.
  const named = chat?.format === 'lines'
  const [a, b] = names.map((n) => n.trim())
  const messages: ChatMessage[] | null = !chat
    ? null
    : !named
      ? chat.messages
      : a && b && a !== b && who.every((w) => w !== null)
        ? chat.messages.map((m, i) => ({ ...m, sender: who[i] === 0 ? a : b }))
        : null

  const pick = async (f: File | undefined) => {
    setMediaError(null)
    if (!f) return
    if (f.size > MAX_MB * 1024 * 1024) return setMediaError(`Recordings can be up to ${MAX_MB} MB.`)
    const minutes = await minutesOf(f)
    if (minutes !== null && minutes > MAX_MINUTES) return setMediaError(`Recordings can be up to ${MAX_MINUTES} minutes long.`)
    setMedia({ file: f, minutes })
  }

  const create = useMutation({
    mutationFn: async () => {
      if (tab === 'paste')
        return (await api<ArgumentCreated>('/arguments', {
          method: 'POST',
          json: { source: 'Text', title, language, consent, emailWhenDone, postAfterVerdict, messages },
        })).id
      const id = uploadId ?? (await api<ArgumentCreated>('/arguments', {
        method: 'POST',
        json: { source: 'Upload', title, language, consent, emailWhenDone, postAfterVerdict },
      })).id
      setUploadId(id)
      qc.invalidateQueries({ queryKey: ['usage'] })
      setProgress(0)
      await uploadFile(id, media!.file, setProgress)
      return id
    },
    onSuccess: (id) => {
      qc.invalidateQueries({ queryKey: ['usage'] })
      navigate(`/arguments/${id}/processing`)
    },
    onSettled: () => setProgress(null),
  })
  const ready = tab === 'upload' ? media !== null : messages !== null

  return (
    <main className="mx-auto flex max-w-300 flex-col gap-8 px-4 pt-9 pb-24 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="m-0 font-logo text-[clamp(44px,6.5vw,88px)] leading-[1.05] tracking-[-0.02em]">
          New <span className="text-brand">argument</span>
        </h1>
        <p className="m-0 max-w-95 leading-relaxed text-muted">Two people, one topic. Pick how you want to bring it in.</p>
      </div>

      <div role="tablist" aria-label="Input type" className="card flex flex-wrap gap-1.5 self-start rounded-[18px] p-1.5">
        {TABS.map((t) => (
          <button
            key={t.id}
            role="tab"
            type="button"
            aria-selected={t.id === tab}
            disabled={!t.ready || create.isPending}
            title={t.ready ? undefined : 'Coming soon'}
            onClick={() => setTab(t.id)}
            className={
              t.id === tab
                ? 'min-h-12 rounded-xl bg-[#5CE1C8] px-6 font-logo text-[15px]'
                : 'min-h-12 rounded-xl px-6 font-logo text-[15px] text-subtle disabled:cursor-not-allowed'
            }
          >
            {t.label}
            {!t.ready && <span className="ml-2 font-sans text-xs">soon</span>}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-start gap-8">
        {tab === 'record' ? (
          <RecordPanel
            options={{ title, language, consent, emailWhenDone, postAfterVerdict }}
            blocked={usedUp ? `You've used all ${usage?.limit} free arguments this month.` : !consent ? 'Tick “We both agree” first.' : null}
          />
        ) : tab === 'upload' ? (
          <section aria-label="Recording" className="card flex min-w-0 flex-[999_1_560px] flex-col gap-5 p-7">
            {!media ? (
              <label
                className="flex cursor-pointer flex-col items-center gap-3 rounded-2xl border-2 border-dashed border-[#A99BFF] bg-white/60 px-6 py-14 text-center focus-within:ring-3 focus-within:ring-haze"
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault()
                  pick(e.dataTransfer.files[0])
                }}
              >
                <span className="font-display text-2xl">Drop the recording here</span>
                <span className="text-muted">or click to choose a file</span>
                <span className="text-sm text-subtle">MP3, M4A, WAV, MP4 or MOV · up to {MAX_MINUTES} minutes and {MAX_MB} MB</span>
                <input type="file" accept={ACCEPT} className="sr-only" onChange={(e) => {
                  pick(e.target.files?.[0])
                  e.target.value = ''
                }} />
              </label>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-[1.5px] border-line bg-white p-5">
                <span className="flex min-w-0 flex-col gap-1">
                  <b className="truncate">{media.file.name}</b>
                  <span className="text-sm text-subtle">
                    {(media.file.size / 1024 / 1024).toFixed(1)} MB{media.minutes !== null && ` · ${Math.max(1, Math.round(media.minutes))} min`}
                  </span>
                </span>
                {!create.isPending && !uploadId && (
                  <button type="button" className="text-sm font-semibold text-brand underline" onClick={() => setMedia(null)}>
                    Use a different file
                  </button>
                )}
              </div>
            )}
            {progress !== null && (
              <div className="flex flex-col gap-2" aria-live="polite">
                <div className="h-3 overflow-hidden rounded-full bg-[#EEEAFB]">
                  <div className="h-full rounded-full bg-brand transition-[width]" style={{ width: `${Math.round(progress * 100)}%` }} />
                </div>
                <span className="text-sm font-semibold text-subtle">Uploading · {Math.round(progress * 100)}%</span>
              </div>
            )}
            <FormError message={mediaError ?? undefined} />
            <p className="m-0 text-sm leading-relaxed text-subtle">
              Both of you should be in the recording. If the connection drops, the upload carries on from where it stopped.
            </p>
          </section>
        ) : (
        <section aria-label="Chat" className="card flex min-w-0 flex-[999_1_560px] flex-col gap-5 p-7">
          {!chat ? (
            <>
              <Field label="Paste the conversation">
                <textarea
                  rows={10}
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder={'[14/10/26, 18:40] Leo: What do you want to grab for dinner?\n[14/10/26, 18:41] Maya: Anything is fine, you choose.'}
                  className="w-full resize-y rounded-xl border-[1.5px] border-line bg-white p-4 font-mono text-sm leading-relaxed font-normal text-ink outline-none focus:border-brand focus:ring-3 focus:ring-haze"
                />
              </Field>
              <div className="flex flex-wrap items-center gap-3">
                <button type="button" className="btn btn-go" disabled={!text.trim() || parse.isPending} onClick={() => read('text', text)}>
                  {parse.isPending ? 'Reading…' : 'Read the chat'}
                </button>
                <button type="button" className="btn btn-ghost text-sm" disabled={parse.isPending} onClick={() => file.current?.click()}>
                  Upload WhatsApp or Messenger export
                </button>
                <span className="text-sm text-subtle">.txt, .md, .json or .zip</span>
                <input
                  ref={file}
                  type="file"
                  accept=".txt,.md,.json,.zip"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0]
                    if (f) read('file', f)
                    e.target.value = ''
                  }}
                />
              </div>
              <FormError message={parse.error?.message} />
            </>
          ) : (
            <>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="m-0 font-display text-2xl">{named ? 'Who wrote what?' : `${chat.senders.length} people found`}</h2>
                <span className="text-sm text-subtle">
                  {chat.messages.length} messages · {chat.messages.reduce((n, m) => n + m.text.length, 0).toLocaleString()} of 50,000 characters
                </span>
              </div>

              {named ? (
                <AssignLines messages={chat.messages} names={names} setNames={setNames} who={who} setWho={setWho} />
              ) : (
                <div className="flex flex-wrap gap-2.5">
                  <Person tone="a">{chat.senders[0]} = Partner A</Person>
                  <Person tone="b">{chat.senders[1]} = Partner B</Person>
                </div>
              )}

              <button type="button" className="self-start text-sm font-semibold text-brand underline" onClick={() => setChat(null)}>
                Use a different chat
              </button>
            </>
          )}
        </section>
        )}

        <aside className="flex min-w-0 flex-[1_1_320px] flex-col gap-5">
          <div className="card flex flex-col gap-5 p-6.5">
            <Field label="Title (optional)">
              <Input value={title} maxLength={100} placeholder="Whose turn is it to do the dishes?" onChange={(e) => setTitle(e.target.value)} />
            </Field>
            <Field label="Language">
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="min-h-13 rounded-xl border-[1.5px] border-line bg-white px-4 text-base font-normal text-ink"
              >
                {LANGUAGES.map(([code, label]) => (
                  <option key={code} value={code}>{label}</option>
                ))}
              </select>
            </Field>
            <Check checked={consent} onChange={(e) => setConsent(e.target.checked)}>
              <b>We both agree</b> to have this argument analysed by FairPoint.
            </Check>
            <Check checked={emailWhenDone} onChange={(e) => setEmailWhenDone(e.target.checked)}>
              Email me when the verdict is ready.
            </Check>
            <Check checked={postAfterVerdict} onChange={(e) => setPostAfterVerdict(e.target.checked)}>
              Post to the public court after the verdict. Names become Partner A and Partner B.
            </Check>
          </div>

          <FormError message={create.error?.message} />
          {usedUp ? (
            <div className="flex flex-col gap-2 rounded-[22px] border-2 border-dashed border-[#A99BFF] bg-white/60 p-5 text-center font-semibold text-muted">
              You've used all {usage.limit} free arguments this month.
              <Link to="/pricing" className="text-brand">Go Pro, or come back on the 1st</Link>
            </div>
          ) : !consent ? (
            <Hint>Tick “We both agree” to continue</Hint>
          ) : tab === 'record' ? (
            <Hint>{consent ? 'Press Start recording when you are both ready' : 'Tick “We both agree” to continue'}</Hint>
          ) : !ready ? (
            <Hint>{tab === 'upload' ? 'Choose the recording first' : named && chat ? 'Name both people and mark every line' : 'Add the chat first'}</Hint>
          ) : (
            <button type="button" className="btn btn-go min-h-17 w-full text-xl" disabled={create.isPending} onClick={() => create.mutate()}>
              {create.isPending ? (tab === 'upload' ? 'Uploading…' : 'Sending…') : uploadId ? 'Carry on uploading →' : 'Judge it →'}
            </button>
          )}
          {usage?.limit != null && !usedUp && (
            <p className="m-0 text-sm text-subtle">{usage.limit - usage.used} of {usage.limit} free arguments left this month.</p>
          )}
          <p className="m-0 text-sm leading-relaxed text-subtle">
            {tab === 'upload'
              ? 'The recording is deleted as soon as it is transcribed. Only the transcript, the script and the verdict stay.'
              : 'The chat text is never stored: only the messages you confirm here, the script and the verdict.'}
          </p>
        </aside>
      </div>
    </main>
  )
}

function Hint({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-17 items-center justify-center rounded-full border-2 border-dashed border-[#A99BFF] bg-white/60 px-5 py-3 text-center text-[15px] font-semibold text-muted">
      {children}
    </div>
  )
}

function Person({ tone, children }: { tone: 'a' | 'b'; children: ReactNode }) {
  return (
    <span className={tone === 'a' ? 'rounded-[10px] bg-[#3346F0] px-3.5 py-2 font-semibold text-white' : 'rounded-[10px] bg-pink px-3.5 py-2 font-semibold text-ink'}>
      {children}
    </span>
  )
}

/** A chat pasted without names: the user names both people and marks who wrote each line. */
function AssignLines({ messages, names, setNames, who, setWho }: {
  messages: ChatMessage[]
  names: string[]
  setNames: (n: string[]) => void
  who: (0 | 1 | null)[]
  setWho: (w: (0 | 1 | null)[]) => void
}) {
  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-3 sm:grid-cols-2">
        {[0, 1].map((i) => (
          <Field key={i} label={`Partner ${i ? 'B' : 'A'}`}>
            <Input value={names[i]} maxLength={100} placeholder={i ? 'e.g. Maya' : 'e.g. Leo'} onChange={(e) => setNames(i ? [names[0], e.target.value] : [e.target.value, names[1]])} />
          </Field>
        ))}
      </div>
      <ol className="m-0 flex max-h-120 list-none flex-col gap-2 overflow-y-auto p-0">
        {messages.map((m, i) => (
          <li key={i} className="flex items-start gap-3 rounded-xl border border-dash bg-white/80 p-3">
            <span className="flex flex-none gap-1" role="group" aria-label={`Who wrote line ${i + 1}`}>
              {([0, 1] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  aria-pressed={who[i] === p}
                  onClick={() => setWho(who.map((w, j) => (j === i ? p : w)))}
                  className={`size-9 rounded-lg border-[1.5px] font-semibold ${who[i] === p ? (p ? 'border-pink bg-pink' : 'border-[#3346F0] bg-[#3346F0] text-white') : 'border-line bg-white'}`}
                >
                  {p ? 'B' : 'A'}
                </button>
              ))}
            </span>
            <span className="min-w-0 pt-1.5 text-[15px] break-words">{m.text}</span>
          </li>
        ))}
      </ol>
    </div>
  )
}
