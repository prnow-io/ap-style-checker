import type { ApMatch, ApMatcher, ApTextContext } from "../types.js"
import { MONTHS, WEEKDAYS, alternatives, apMonth, fullMonth } from "../data.js"

const SHORT = alternatives(MONTHS.flatMap((m) => m.short))
const ANY_MONTH = alternatives(MONTHS.flatMap((m) => [m.name, ...m.short]))

type Hit = RegExpMatchArray & { index: number }
const hits = (text: string, pattern: RegExp): Hit[] => [...text.matchAll(pattern)] as Hit[]

const FULL_DATE = new RegExp(`\\b((?:${ANY_MONTH})\\.?) (\\d{1,2})(st|nd|rd|th)?(?!\\d|:\\d)(?:(,?) (\\d{4})(?!\\d))?`, "g")

/** "December 15th, 2026" written the AP way, with the rules that were broken. Null when nothing was. */
export function apDate(m: RegExpMatchArray, needsCommaAfter: boolean): { text: string; broken: string[] } | null {
  const [, month, day, ordinal, comma, year] = m
  if (Number(day) < 1 || Number(day) > 31) return null
  const broken = [
    ...(month === apMonth(month) ? [] : ["month-form"]),
    ...(ordinal ? ["ordinal-date"] : []),
    ...(year && (comma === "" || needsCommaAfter) ? ["comma-after-year"] : []),
  ]
  if (broken.length === 0) return null
  return { text: `${apMonth(month)} ${day}${year ? `, ${year}${needsCommaAfter ? "," : ""}` : ""}`, broken }
}

/** Every full date in a text put the AP way. Used for the date inside a dateline. */
export function withApDates(text: string): string {
  return text.replace(FULL_DATE, (...args) => apDate(args as unknown as RegExpMatchArray, false)?.text ?? args[0])
}

function fullDates(ctx: ApTextContext): ApMatch[] {
  return hits(ctx.text, FULL_DATE).flatMap((m) => {
    const end = m.index + m[0].length
    const fixed = apDate(m, ctx.field !== "headline" && /^ [A-Za-z]/.test(ctx.text.slice(end)))
    if (!fixed) return []
    const [ruleId, ...also] = fixed.broken
    return [{ ruleId, also, start: m.index, end, suggestion: fixed.text }]
  })
}

const MONTH_AND_YEAR = new RegExp(`\\b((?:${SHORT})\\.?) (\\d{4})(?!\\d)`, "g")

function monthAndYear(ctx: ApTextContext): ApMatch[] {
  return hits(ctx.text, MONTH_AND_YEAR).map((m) => ({
    ruleId: "month-form",
    start: m.index,
    end: m.index + m[0].length,
    suggestion: `${fullMonth(m[1])} ${m[2]}`,
  }))
}

const TIME = /(?<![\d:.$])(\d{1,2})(?::(\d{2}))? ?(?:([ap])\.m\.|([ap])\.?m\b\.?)/gi
const TWELVE = /(?<![\d:.$])12(?::00)? (noon|midnight)\b/gi
/** After "p.m." these go on with the same sentence, capital or not. */
const GOES_ON = new RegExp(`^ (?:[A-Z]{2,4}\\b|(?:${ANY_MONTH}|Mon|Tues|Wednes|Thurs|Fri|Satur|Sun)(?:day)?\\b)`)

function times(ctx: ApTextContext): ApMatch[] {
  const clock = hits(ctx.text, TIME).flatMap((m) => {
    const hour = Number(m[1])
    const half = (m[3] ?? m[4]).toLowerCase()
    if (hour < 1 || hour > 12) return []
    const end = m.index + m[0].length
    const after = ctx.text.slice(end)
    const isTwelve = hour === 12 && (m[2] ?? "00") === "00"
    // The last period of "p.m." can also be the end of the sentence. "noon" has none, so it is put back.
    const endsSentence = m[0].endsWith(".") && !GOES_ON.test(after) && /^["”’)]*(?:\s*$| +["“‘(]?[A-Z])/.test(after)
    const suggestion = isTwelve
      ? `${half === "p" ? "noon" : "midnight"}${endsSentence ? "." : ""}`
      : `${hour}${m[2] && m[2] !== "00" ? `:${m[2]}` : ""} ${half}.m.`
    return m[0] === suggestion ? [] : [{ ruleId: "time-form", start: m.index, end, suggestion }]
  })
  const words = hits(ctx.text, TWELVE).map((m) => ({
    ruleId: "time-form",
    start: m.index,
    end: m.index + m[0].length,
    suggestion: m[1].toLowerCase(),
  }))
  return [...clock, ...words]
}

const WEEKDAY = new RegExp(
  `\\b(${alternatives(WEEKDAYS.keys())})\\.(?=,| (?:\\d|(?:${ANY_MONTH})\\b|(?:at|and|to|through)\\b))`,
  "g",
)

function weekdays(ctx: ApTextContext): ApMatch[] {
  return hits(ctx.text, WEEKDAY).map((m) => ({
    ruleId: "weekday-name",
    start: m.index,
    end: m.index + m[0].length,
    suggestion: WEEKDAYS.get(m[1]) ?? null,
  }))
}

/** Only after "the" and the like: "1990's best film" is about one year. */
const DECADE = /(?<=\b(?:the|early|late|mid)[ -])(1[6-9]\d0|20\d0)['’]s\b/gi

function decades(ctx: ApTextContext): ApMatch[] {
  return hits(ctx.text, DECADE).map((m) => ({ ruleId: "decade-form", start: m.index, end: m.index + m[0].length, suggestion: `${m[1]}s` }))
}

export const dateRules: ApMatcher = (ctx) => [fullDates, monthAndYear, times, weekdays, decades].flatMap((rule) => rule(ctx))
