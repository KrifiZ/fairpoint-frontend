// Hand-written to match the API's JSON (camelCase).
// ponytail: generate from /openapi/v1.json once the auth endpoints stop returning 501.

export type Plan = 'Free' | 'Pro'

export interface Me {
  id: string
  displayName: string
  email: string
  emailVerifiedAt: string | null
  plan: Plan
}

export interface Usage {
  used: number
  limit: number | null
  plan: Plan
}

/** ASP.NET Core ProblemDetails, the API's error body. */
export interface ProblemDetails {
  title?: string
  detail?: string
  status?: number
  errors?: Record<string, string[]>
}

/** One chat message; sender is null when the user still has to say who wrote it. */
export interface ChatMessage {
  sender: string | null
  text: string
  at?: string | null
}

/** POST /api/arguments/parse-chat. Format "lines" means no names were found: senders is empty. */
export interface ParsedChat {
  format: 'whatsapp' | 'messenger' | 'names' | 'lines'
  senders: string[]
  messages: ChatMessage[]
}

export interface ArgumentCreated {
  id: string
  status: string
}

export type ArgumentStatus = 'Uploading' | 'Queued' | 'Transcribing' | 'Labelling' | 'Writing' | 'Scoring' | 'Done' | 'Failed' | 'Flagged'
export type Speaker = 'A' | 'B'

export interface ScriptLine {
  speaker: Speaker
  text: string
}

export interface Summary {
  topic: string
  positionA: string
  positionB: string
  outcome: 'agreed' | 'compromise' | 'unresolved'
}

export interface Criterion {
  score: number
  reason: string
}

export interface PersonScores {
  onTopic: Criterion
  listening: Criterion
  consistency: Criterion
  respect: Criterion
}

export interface Moment {
  speaker: Speaker
  quote: string
  at: string
  tag: string
  reason: string
}

export interface Verdict {
  scores: { a: PersonScores; b: PersonScores }
  moments: Moment[]
  winRate: { a: number; b: number; draw: boolean }
}

/** GET /api/arguments/{id}. Script and summary arrive before the verdict; a flagged argument never gets one. */
export interface ArgumentDetails {
  id: string
  title: string | null
  source: 'Record' | 'Upload' | 'Text'
  status: ArgumentStatus
  language: string
  speakerAName: string
  speakerBName: string
  messageCount: number | null
  durationSec: number | null
  emailWhenDone: boolean
  postAfterVerdict: boolean
  error: string | null
  /** Failed, and the transcript survived, so POST /retry can run the analysis again. */
  canRetry: boolean
  /** While working: how many seconds recent arguments of this source took in total. Null when there is no history. */
  expectedSec: number | null
  /** The court case made from this argument, if it was posted. */
  courtCaseNo: number | null
  /** Live recordings: pieces received, and pieces already turned into text. */
  chunksReceived: number
  chunksDone: number
  createdAt: string
  doneAt: string | null
  mediaDeletedAt: string | null
  script: ScriptLine[] | null
  summary: Summary | null
  verdict: Verdict | null
  safetyFlag: boolean
}

/** GET /api/arguments, newest first. Names stand in when there is no title. */
export interface ArgumentListItem {
  id: string
  title: string | null
  speakerAName: string
  speakerBName: string
  source: ArgumentDetails['source']
  status: ArgumentStatus
  createdAt: string
  doneAt: string | null
}

// Public court. Names are Partner A and B everywhere except OwnerView, which only the owner and their partner get.
export type Side = 'A' | 'B'
export type CourtSort = 'trending' | 'newest' | 'close' | 'unvoted'
export type CaseStatus = 'Open' | 'Closed' | 'Hidden' | 'Removed'

export interface Split {
  votesA: number
  votesB: number
  aPct: number
}

export interface DocketRow {
  caseNo: number
  name: string
  topic: string
  source: ArgumentDetails['source']
  messageCount: number | null
  durationMin: number | null
  openedAt: string
  closesAt: string
  votes: number
  closeCall: boolean
  yourVote: Side | null
  /** Only once the caller has voted (or owns the case). */
  split: Split | null
  isOwner: boolean
}

export interface DocketPage {
  items: DocketRow[]
  nextCursor: number | null
}

export interface CourtCase {
  caseNo: number
  name: string
  topic: string
  status: CaseStatus
  source: ArgumentDetails['source']
  messageCount: number | null
  durationMin: number | null
  openedAt: string
  closesAt: string
  votes: number
  script: ScriptLine[]
  summary: Summary
  yourVote: Side | null
  split: Split | null
  isOwner: boolean
}

export interface ReasonShare {
  reason: string
  pct: number
}

export interface VoterStats {
  votes: number
  agreedWithCrowd: number
  agreedWithAi: number
}

export interface CourtResult {
  caseNo: number
  name: string
  topic: string
  status: CaseStatus
  crowd: Split
  ai: { a: number; b: number; draw: boolean }
  agree: boolean | null
  reasons: ReasonShare[]
  keyMoment: Moment | null
  yourVote: Side | null
  record: VoterStats
  /** The newest open case the caller hasn't voted on. */
  next: { caseNo: number; name: string } | null
}

export interface OwnerView {
  caseNo: number
  name: string
  topic: string
  status: CaseStatus
  openedAt: string
  closesAt: string
  crowd: Split
  lastHour: number
  ai: { a: number; b: number; draw: boolean }
  agree: boolean | null
  /** Partner A's share of votes at the end of each step since posting; null before the first vote. */
  hourly: (number | null)[]
  hoursPerPoint: number
  reasons: ReasonShare[]
  partnerAName: string
  partnerBName: string
  dailySummary: boolean
  /** Only for the owner, and only while sharing is on. */
  shareToken: string | null
}

export type NotificationType = 'VerdictReady' | 'ProcessingFailed' | 'CourtVotes' | 'CaseClosed' | 'ProActive' | 'EmailVerified' | 'Quota'
export type NotificationFilter = 'all' | 'unread' | 'verdicts' | 'court' | 'account'

export interface NotificationItem {
  id: string
  type: NotificationType
  title: string
  body: string
  link: string | null
  createdAt: string
  readAt: string | null
}

export interface NotificationPage {
  items: NotificationItem[]
  unread: number
  /** Pass back as `cursor` for the next page; null on the last one. */
  nextCursor: string | null
}

/** Email switches. Account and payment emails are always sent. */
export interface NotificationSettings {
  verdictReady: boolean
  courtVotes: boolean
  dailySummary: boolean
  productNews: boolean
}
