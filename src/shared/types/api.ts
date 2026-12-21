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
