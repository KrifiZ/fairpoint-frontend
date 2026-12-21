/** Labels for the API's fixed moment tags (backend docs/system-design.md). The effect is for display only. */
export const TAGS: Record<string, { label: string; effect: number }> = {
  old_fight: { label: 'OLD FIGHT DRAGGED IN', effect: -1 },
  changing_subject: { label: 'CHANGING THE SUBJECT', effect: -1 },
  back_on_topic: { label: 'BACK ON TOPIC', effect: 1 },
  names_real_issue: { label: 'NAMES THE REAL ISSUE', effect: 1 },
  not_listening: { label: 'NOT LISTENING', effect: -1 },
  putting_words_in_mouth: { label: 'PUTTING WORDS IN THEIR MOUTH', effect: -1 },
  acknowledges_other_side: { label: 'HEARD THE OTHER SIDE', effect: 1 },
  asks_to_understand: { label: 'ASKS TO UNDERSTAND', effect: 1 },
  moving_goalposts: { label: 'MOVING THE GOALPOSTS', effect: -1 },
  contradiction: { label: 'CONTRADICTION DETECTED', effect: -1 },
  compromise_offered: { label: 'COMPROMISE OFFERED', effect: 1 },
  concedes_fair_point: { label: 'CONCEDES A FAIR POINT', effect: 1 },
  always_never: { label: 'ALWAYS / NEVER', effect: -1 },
  insult: { label: 'INSULT', effect: -2 },
  contempt: { label: 'CONTEMPT', effect: -2 },
  walking_out: { label: 'WALKING OUT', effect: -2 },
  apology: { label: 'APOLOGY', effect: 1 },
  calm_feelings: { label: 'SAYS HOW THEY FEEL', effect: 1 },
  de_escalates: { label: 'DE-ESCALATES', effect: 1 },
}

export function tagLabel(code: string) {
  const t = TAGS[code]
  if (!t) return code.replaceAll('_', ' ').toUpperCase()
  return `${t.label} ${t.effect > 0 ? '+' : '−'}${Math.abs(t.effect)}`
}
