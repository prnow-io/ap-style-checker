import type { ApMatch, ApMatcher, ApTextContext } from "../types.js"
import { JOB_TITLE_WORDS, MONTHS, US_STATES, WEEKDAYS, alternatives } from "../data.js"
import { overlaps, textBefore } from "../text.js"
import { readDateline } from "./places.js"

type Hit = RegExpMatchArray & { index: number }
const hits = (text: string, pattern: RegExp): Hit[] => [...text.matchAll(pattern)] as Hit[]
const at = (ruleId: string, m: Hit, suggestion: string | null): ApMatch => ({ ruleId, start: m.index, end: m.index + m[0].length, suggestion })

const LIST_WORD = "[\\w$%'’&-]+"
const LAST_ITEMS = new RegExp(`(?<=[\\w%”"]), ((?:${LIST_WORD} ){0,2})(${LIST_WORD}), (and|or)(?= [\\w“"])`, "g")
/** An item that opens like this is a remark set off by commas, not part of a list. */
const ASIDE = /^(?:an?|the|who|whose|which|where|when|while|that|but|and|or|as|including|such|with|said|says|according|its?|their|his|her|our)\b/i
const STATE_FORMS = new Set(US_STATES.flatMap((s) => [s.name, s.ap]))

function serialCommas(ctx: ApTextContext): ApMatch[] {
  return hits(ctx.text, LAST_ITEMS).flatMap((m) => {
    const item = `${m[1]}${m[2]}`
    const skip =
      ASIDE.test(item) ||
      / (?:and|or) /i.test(` ${item} `) ||
      /^\d+$/.test(item) || // a year, or an age: "her son, 5, and her daughter"
      STATE_FORMS.has(item) ||
      JOB_TITLE_WORDS.has(m[2].toLowerCase()) ||
      /^C[A-Z]O$/.test(m[2]) ||
      /^ \S+ (?:and|or)\b/.test(ctx.text.slice(m.index + m[0].length)) // "eggs, toast, and ham and cheese"
    const start = m.index + 2 + m[1].length
    return skip ? [] : [{ ruleId: "serial-comma", start, end: m.index + m[0].length, suggestion: `${m[2]} ${m[3]}` }]
  })
}

// In the patterns below "(?<![...])" makes a word match once, from its start. Without it a long word is tried again from
// each of its letters.

function quotePunctuation(ctx: ApTextContext): ApMatch[] {
  return hits(ctx.text, /(?<![\wÀ-ÿ'’%)-])([\wÀ-ÿ'’%)-]+)(["”])([,.])(?![\w.])/g).flatMap((m) =>
    m[2] === '"' && /\d$/.test(m[1]) ? [] : [at("quote-punctuation", m, `${m[1]}${m[3]}${m[2]}`)], // 5", is an inch mark
  )
}

const DAY_OR_MONTH = `(?:${alternatives([...WEEKDAYS].flat())}|${alternatives(MONTHS.flatMap((m) => [m.name, ...m.short]))})`
const RANGE_FROM = new RegExp(`(?:\\d(?:%|st|nd|rd|th)?|\\b(?:[ap]\\.?m\\.?|AM|PM|noon|midnight|million|billion|trillion|${DAY_OR_MONTH}\\.?))$`)
const RANGE_TO = new RegExp(`^(?:[$€£]?\\d|(?:noon|midnight|${DAY_OR_MONTH})\\b)`)
const MAX_WORD = 60

function dashes(ctx: ApTextContext): ApMatch[] {
  const { text } = ctx
  const opening = ctx.isOpening ? readDateline(text) : null
  return hits(text, /(?:(?<!-)--+|—)( ?)(?=[^\s>—-])| – (?=\S)/g).flatMap((m) => {
    const mark = m.index + (m[0].startsWith(" ") ? 1 : 0)
    const wordEnd = text[mark - 1] === " " ? mark - 1 : mark
    if (text[mark] === "—" && wordEnd < mark && m[1]) return [] // right as it is
    const word = /[^\s—]*$/.exec(textBefore(text, wordEnd, MAX_WORD))?.[0] ?? ""
    const end = m.index + m[0].length
    // "9 a.m. – 5 p.m." is a range, not a pause.
    if (word === "" || (RANGE_FROM.test(word) && RANGE_TO.test(text.slice(end, end + MAX_WORD)))) return []
    // A web address before the dash stays out of the change: addresses are never touched.
    const isAddress = ctx.protectedRanges.some((range) => overlaps(range, { start: wordEnd - word.length, end: wordEnd }))
    const start = isAddress ? wordEnd : wordEnd - word.length
    const match = { ruleId: "dash-spacing", start, end, suggestion: `${text.slice(start, wordEnd)} — ` }
    return opening && overlaps(opening, match) ? [] : [match]
  })
}

function ellipses(ctx: ApTextContext): ApMatch[] {
  return hits(ctx.text, /(?<![\wÀ-ÿ,'’")”])([\wÀ-ÿ,'’")”]+)( ?)(?:…|(?<!\.)\.{3}(?!\.))( ?)(?=[\wÀ-ÿ“"])/g)
    .filter((m) => !(m[2] && m[3]))
    .map((m) => at("ellipsis-spacing", m, `${m[1]} ... `))
}

function bracketsInQuotes(ctx: ApTextContext): ApMatch[] {
  return hits(ctx.text, /\[[^[\]]+\]/g)
    .map((m) => at("brackets-in-quote", m, null))
    .filter((match) => ctx.quotes.some((q) => q.start <= match.start && match.end <= q.end))
}

function exclamationMarks(ctx: ApTextContext): ApMatch[] {
  return hits(ctx.text, /(?<![\wÀ-ÿ'’)])[\wÀ-ÿ'’)]+!+/g).flatMap((m) => {
    const isName = /^(?:Yahoo|Jeopardy)!/.test(m[0]) || /^ [a-z]/.test(ctx.text.slice(m.index + m[0].length))
    return isName ? [] : [at("exclamation-mark", m, null)]
  })
}

export const punctuationRules: ApMatcher = (ctx) =>
  [serialCommas, quotePunctuation, dashes, ellipses, bracketsInQuotes, exclamationMarks].flatMap((rule) => rule(ctx))
