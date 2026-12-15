import type { ApDoc, ApRange } from "./types.js"

const SPACES = /[\u00a0\u2007\u202f]/g
const HYPHENS = /[\u2010\u2011]/g

/**
 * Word and Google Docs paste non-breaking spaces, and model names often hold a non-breaking hyphen. Swapped one for one,
 * so positions in the text still hold.
 */
export function plainText(text: string): string {
  return text.replace(SPACES, " ").replace(HYPHENS, "-")
}

export function overlaps(a: ApRange, b: ApRange): boolean {
  return a.start < b.end && a.end > b.start
}

export function isCapitalized(word: string): boolean {
  return /^[A-ZÀ-Þ]/.test(word)
}

/**
 * The inside of each double-quoted passage. A quote left open runs to the end of the paragraph, because a quote over
 * several paragraphs only closes in the last one. A curly closing mark with nothing open protects what stands before it.
 */
export function quoteRanges(text: string): ApRange[] {
  const ranges: ApRange[] = []
  let open = -1
  let last = 0
  const close = (end: number) => {
    if (end > open) ranges.push({ start: open, end })
    open = -1
    last = end + 1
  }
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i]
    if (ch === "“") {
      if (open < 0) open = i + 1
    } else if (ch === "”") {
      if (open < 0) open = last
      close(i)
    } else if (ch === '"') {
      if (open >= 0) close(i)
      else if (!/\d/.test(text[i - 1] ?? "")) open = i + 1 // after a digit it is an inch mark
    }
  }
  if (open >= 0 && open < text.length) ranges.push({ start: open, end: text.length })
  return ranges
}

const ADDRESSES =
  /\b(?:https?:\/\/|www\.)[^\s<>"“”]+|(?<![\w.+-])[\w.+-]+@[\w-]+(?:\.[\w-]+)+|(?<![\w.]|\w-)(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+(?:com|org|net|io|co|gov|edu|ai|app|dev|us|uk|info|biz|news|tv|ca|eu|de|fr)\b(?:\/[^\s<>"“”]*)?|[@#]\w+/gi

/** Web addresses, email addresses, handles and hashtags. */
export function addressRanges(text: string): ApRange[] {
  return [...text.matchAll(ADDRESSES)].map((m) => ({ start: m.index, end: m.index + m[0].length }))
}

const ABBREVIATION =
  /(?:\b(?:Inc|Corp|Co|Ltd|Bros|Mr|Mrs|Ms|Dr|Prof|Gov|Sen|Rep|Rev|Gen|Lt|Sgt|Jr|Sr|St|Ave|Blvd|No|Vol|Fig|Ch|Sec|Ver|Dept|Univ|Assn|vs|etc|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sept?|Oct|Nov|Dec|Ala|Ariz|Ark|Calif|Colo|Conn|Del|Fla|Ga|Ill|Ind|Kan|Ky|La|Md|Mass|Mich|Minn|Miss|Mo|Mont|Neb|Nev|Okla|Ore|Pa|Tenn|Va|Vt|Wash|Wis|Wyo)|\b[A-Za-z])\.$/

/** "AUSTIN, Texas, Dec. 15, 2026 — ": what stands before the first sentence of a release. */
const DATELINE_BEFORE = /^\s*[A-Z][A-Z .'’]{2,}[^—–]{0,90}(?:—|–|--|\s-)\s*$/

/**
 * Rules look back only this far from a hit. Looking back over the whole text each time makes a long one take seconds.
 */
const LOOK_BACK = 200

export function textBefore(text: string, index: number, length = LOOK_BACK): string {
  return text.slice(Math.max(0, index - length), index)
}

/** Where the run of `chars` that ends the text starts. */
function runStart(text: string, chars: RegExp): number {
  let start = text.length
  while (start > 0 && chars.test(text[start - 1])) start -= 1
  return start
}

const BEFORE_A_WORD = /[\s"“‘'([]/
const AFTER_A_SENTENCE = /["”’')\]]/

/** Whether only spaces stand between the start of a line and `index`. */
export function opensLine(text: string, index: number): boolean {
  const before = textBefore(text, index)
  const spaces = before.slice(runStart(before, /\s/))
  return spaces.length === index || spaces.includes("\n")
}

/** Whether the word at `index` opens a sentence. */
export function isSentenceStart(text: string, index: number): boolean {
  const before = textBefore(text, index)
  const end = runStart(before, BEFORE_A_WORD)
  if (end === 0 || before.slice(end).includes("\n")) return true
  if (before.length === index && DATELINE_BEFORE.test(before)) return true
  const bare = before.slice(0, end)
  const unquoted = bare.slice(0, runStart(bare, AFTER_A_SENTENCE))
  if (/[!?]$/.test(unquoted)) return true
  return unquoted.endsWith(".") && !ABBREVIATION.test(unquoted.slice(-12))
}

export interface ApWordAt extends ApRange {
  word: string
}

const WORD = "[A-Za-zÀ-ÿ0-9&][A-Za-zÀ-ÿ0-9&'’-]*"
const WORD_BEFORE = new RegExp(`(${WORD}) $`)
const WORD_AFTER = new RegExp(`^ (${WORD})`)

/** The word one space before `index`, with no punctuation between. */
export function wordBefore(text: string, index: number): ApWordAt | null {
  const before = textBefore(text, index)
  const m = before.endsWith(" ") ? WORD_BEFORE.exec(before) : null
  if (!m) return null
  const start = index - before.length + m.index
  return { word: m[1], start, end: start + m[1].length }
}

/** The word one space after `index`, with no punctuation between. */
export function wordAfter(text: string, index: number): ApWordAt | null {
  const m = WORD_AFTER.exec(text.slice(index))
  return m ? { word: m[1], start: index + 1, end: index + 1 + m[1].length } : null
}

/** A capitalized word that is part of a name, not just the first word of its sentence. */
export function isNameWord(text: string, at: ApWordAt | null): boolean {
  return at !== null && isCapitalized(at.word) && !isSentenceStart(text, at.start)
}

export function countWords(text: string): number {
  return text.split(/\s+/).filter((word) => /[A-Za-zÀ-ÿ0-9]/.test(word)).length
}

export function countApWords(doc: ApDoc): number {
  return [doc.headline, doc.summary, ...doc.blocks].reduce((sum, text) => sum + countWords(text), 0)
}
