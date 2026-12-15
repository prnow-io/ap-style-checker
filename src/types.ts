export type ApField = "headline" | "summary" | "body"

/** "fix" is clearly wrong. "review" is often wrong, and a person decides. */
export type ApLevel = "fix" | "review"

export type ApGroup = "Numbers" | "Dates and times" | "Places" | "Names and titles" | "Punctuation" | "Words"

export type ApSourceId = "purdue" | "poynter-percent" | "poynter-mistakes" | "aces" | "dictionary" | "kennesaw" | "prdaily" | "writing-explained"

/** A release as plain text. `blocks` are its paragraphs, list items included. */
export interface ApDoc {
  headline: string
  summary: string
  blocks: string[]
}

export interface ApRange {
  start: number
  end: number
}

export interface ApFinding {
  /** `${ruleId}:${field}:${block}:${start}` */
  id: string
  ruleId: string
  /** Other rules the same suggestion puts right. */
  also?: string[]
  field: ApField
  /** Which paragraph; 0 for the headline and the summary. */
  block: number
  start: number
  end: number
  /** The characters as they are in the text. */
  quote: string
  /** What to write instead. Null when nothing certain can be put in. */
  suggestion: string | null
  level: ApLevel
}

export interface ApRule {
  id: string
  group: ApGroup
  level: ApLevel
  title: string
  /** Our own words, not a quote from the Stylebook. */
  why: string
  sources: ApSourceId[]
}

export interface ApMatch extends ApRange {
  ruleId: string
  also?: string[]
  suggestion: string | null
  /** Replaces the rule's own level. */
  level?: ApLevel
}

export interface ApTextContext {
  /** Non-breaking spaces are plain spaces here; every position is unchanged. */
  text: string
  field: ApField
  block: number
  /** The paragraph where the release itself begins, dateline included. Lines of highlights may stand above it. */
  isOpening: boolean
  /** Insides of direct quotes. */
  quotes: ApRange[]
  /** Web and email addresses, handles and hashtags. */
  protectedRanges: ApRange[]
}

export type ApMatcher = (ctx: ApTextContext) => ApMatch[]

export type ApGrade = "A" | "B" | "C" | "D" | "F"
