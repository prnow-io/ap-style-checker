import type { ApMatch, ApMatcher, ApTextContext } from "../types.js"
import { MONTHS, NUMBER_WORDS, alternatives, smallNumberWord } from "../data.js"
import { isCapitalized, isSentenceStart, opensLine, textBefore, wordAfter, wordBefore } from "../text.js"

const FIGURE = "\\d[\\d,]*(?:\\.\\d+)?"
const WORDS = alternatives(NUMBER_WORDS.keys())
const AMOUNT = `${FIGURE}|${WORDS}`
/** Not in the middle of another number or a price. */
const FREE = "(?<![\\w.,:/$€£¥#+–-])"
const SCALE = "million|billion|trillion"

const figure = (value: string): string => String(NUMBER_WORDS.get(value.toLowerCase()) ?? value)
const isWord = (value: string | undefined): boolean => value !== undefined && NUMBER_WORDS.has(value.toLowerCase())

type Hit = RegExpMatchArray & { index: number }
const hits = (ctx: ApTextContext, pattern: RegExp): Hit[] => [...ctx.text.matchAll(pattern)] as Hit[]
const at = (ruleId: string, m: Hit, suggestion: string | null): ApMatch => ({ ruleId, start: m.index, end: m.index + m[0].length, suggestion })

const PERCENT = new RegExp(
  `${FREE}(?:(${AMOUNT})( to | or |[-–]| and (?<=\\bbetween (?:${AMOUNT}) and )))?(${AMOUNT})(?: ?per ?cent\\b| %)`,
  "gi",
)

function percent(ctx: ApTextContext): ApMatch[] {
  return hits(ctx, PERCENT).flatMap((m) => {
    // Spelled out because it opens the sentence.
    if (isWord(m[1] ?? m[3]) && isSentenceStart(ctx.text, m.index)) return []
    return [at("percent-sign", m, m[1] ? `${figure(m[1])}%${m[2]}${figure(m[3])}%` : `${figure(m[3])}%`)]
  })
}

const SCALES = [
  { name: "trillion", value: 1e12 },
  { name: "billion", value: 1e9 },
  { name: "million", value: 1e6 },
]

/** "$3,500,000" as "$3.5 million"; null when that would need more than one decimal. */
function roundDollars(digits: string): string | null {
  const value = Number(digits.replace(/,/g, ""))
  const scale = SCALES.find((s) => value >= s.value)
  if (!scale) return null
  const tenths = (value / scale.value) * 10
  return Number.isInteger(tenths) ? `$${tenths / 10} ${scale.name}` : null
}

const DOLLARS_TWICE = new RegExp(`\\$(${FIGURE})(?: (${SCALE}))? dollars\\b`, "gi")
const LONG_DOLLARS = /\$(\d{1,3}(?:,\d{3}){2,})(?![\d,]*\d|\.\d)/g
const DOLLARS_IN_WORDS = new RegExp(`${FREE}(${AMOUNT})(?: (${SCALE}))? dollars\\b`, "gi")

function money(ctx: ApTextContext): ApMatch[] {
  const withScale = (amount: string, scale?: string) => `$${figure(amount)}${scale ? ` ${scale}` : ""}`
  return [
    ...hits(ctx, DOLLARS_TWICE).map((m) => at("money", m, withScale(m[1], m[2]))),
    ...hits(ctx, LONG_DOLLARS).flatMap((m) => {
      const suggestion = roundDollars(m[1])
      return suggestion ? [at("money", m, suggestion)] : []
    }),
    ...hits(ctx, DOLLARS_IN_WORDS).flatMap((m) =>
      isWord(m[1]) && isSentenceStart(ctx.text, m.index) ? [] : [at("money", m, withScale(m[1], m[2]))],
    ),
  ]
}

const AGE = /(?<![\w.,-])(\d{1,3})([ -])(years?)([ -])(old)\b/gi
const AFTER_VERB = /\b(?:is|are|was|were|be|been|turned|turns)\s$/i

function ages(ctx: ApTextContext): ApMatch[] {
  return hits(ctx, AGE).flatMap((m) => {
    const year = m[3].slice(0, 4)
    const asAdjective = `${m[1]}-${year}-${m[5]}`
    const alone = `${m[1]} ${year}s ${m[5]}`
    if (m[0] === asAdjective || m[0] === alone) return []
    const endsThere = !/^ [a-z]/i.test(ctx.text.slice(m.index + m[0].length))
    return [at("ages", m, AFTER_VERB.test(textBefore(ctx.text, m.index)) && endsThere ? alone : asAdjective)]
  })
}

/** What a figure can belong to: "gate 4", "ages of 5 and 12". It stays a figure then. */
const NUMBERED = `versions?|phases?|types?|levels?|pages?|chapters?|grades?|steps?|stages?|tiers?|rooms?|suites?|units?|parts?|sections?|articles?|items?
  |zones?|class|classes|sizes?|nos?\\.?|numbers?|ages?|aged|under|over age|days?|weeks?|months?|quarters?|years?|rounds?|series|figures?|tables?|lines?
  |options?|questions?|gates?|lanes?|doors?|buildings?|bays?|halls?|booths?|stands?|floors?|lots?|channels?|routes?|exits?|highways?|districts?|wards?
  |platforms?|tracks?|terminals?|windows?|seats?|rows?|seasons?|episodes?|volumes?|issues?|games?|sets?|models?|generations?|category|categories|scopes?
  |codes?|schedules?|waves?|cohorts?|batch|batches|modules?|lessons?|exhibits?|notes?|footnotes?|appendix|rules?|press|dial|extension|rated|ratings?
  |scored|scores?|scales?|index|apartments?|apt\\.?|groups?`.replace(/\s*\n\s*/g, "")
const NUMBERED_THING = new RegExp(`\\b(?:${NUMBERED})(?: of)?\\s$`, "i")
/** "Dec. 1" */
const IN_A_DATE = new RegExp(`\\b(?:${alternatives(MONTHS.flatMap((m) => [m.name, ...m.short]))})\\.? $`)
const UNIT_AFTER =
  /^(?:["”'’″′]|[ -]?(?:inch(?:es)?|in\.|foot|feet|ft|miles?|yards?|pounds?|lbs?|ounces?|oz|tons?|acres?|degrees?|percent(?:age)?|per cent|met(?:er|re)s?|kilomet(?:er|re)s?|km|cm|mm|m|grams?|g|kg|kilograms?|lit(?:er|re)s?|gallons?|cups?|pints?|quarts?|teaspoons?|tablespoons?|tsp|tbsp|carats?|knots?|barrels?|hectares?|watts?|[kmg]wh?|mg|ml|[kmgt]b|[mg]bps|volts?|amps?|mph|[mg]?hz|[ap]\.?m\b|o['’]clock|million|billion|trillion|thousand|cents?|dollars?|euros?|(?:years?|months?|weeks?|days?) old|by \d|hours? \d|minutes? \d|seconds? \d)(?![a-z]))/i
const JOINED = "(?:,? (?:and|or|to|through|thru|out of|of|in|x|by|vs\\.?)| ?[–—x×/-])"
/** "from 3 to 5 p.m.", "4 out of 5", "chapters 1, 2 and 3": what goes for one of them goes for all, so none is touched. */
const PARTNER_BEFORE = new RegExp(`(?:(?<![\\w.])(?:\\d[\\d,.]*|${WORDS})(?:%|st|nd|rd|th|\\+)?${JOINED}|(?<![\\d,.])\\d{1,3},) $`, "i")
const PARTNER_AFTER = new RegExp(`^(?:${JOINED}|,) [$€£]?(?:\\d|(?:${WORDS})\\b)`, "i")
const AGE_LIMIT = /^ (?:and|or) (?:under|over|older|younger|up|above|below)\b/i
const COMMON_OPENER = /^(?:the|our|these|those|all|its|their|his|her|my|your|for|with|in|of|after|within|about|only|just|over|and|but|at|on|to|from|some)$/i
const SMALL = /(?<![\w.,:/$€£¥#+[–-])([1-9])(?![\w%:/)\]–+-]|[.,]\d| \(?\d)/g

/** Whether a figure below 10 is one AP keeps as a figure, or may be one. */
function staysFigure(text: string, start: number): boolean {
  const before = textBefore(text, start, 80)
  const after = text.slice(start + 1, start + 81)
  return (
    (opensLine(text, start) && /^\.\s/.test(after)) || // "1. Open the box"
    UNIT_AFTER.test(after) ||
    NUMBERED_THING.test(before) ||
    PARTNER_BEFORE.test(before) ||
    PARTNER_AFTER.test(after) ||
    AGE_LIMIT.test(after) ||
    (before.endsWith(", ") && after.startsWith(",")) || // "Her son, 5, came along."
    IN_A_DATE.test(before) ||
    // "Vol. 2": a short form that goes with its number.
    (/\b[A-Z][A-Za-z]*\. $/.test(before) && !isSentenceStart(text, start))
  )
}

function spellOutSmall(ctx: ApTextContext): ApMatch[] {
  if (ctx.field === "headline") return []
  return hits(ctx, SMALL).flatMap((m) => {
    if (staysFigure(ctx.text, m.index)) return []
    if (isCapitalized(wordAfter(ctx.text, m.index + 1)?.word ?? "")) return []
    const previous = wordBefore(ctx.text, m.index)
    const opener = previous && COMMON_OPENER.test(previous.word) && isSentenceStart(ctx.text, previous.start)
    if (previous && /[A-Z]/.test(previous.word) && !opener) return []
    const word = smallNumberWord(Number(m[1]))
    return [at("spell-out-small", m, isSentenceStart(ctx.text, m.index) ? word[0].toUpperCase() + word.slice(1) : word)]
  })
}

const TEN_AND_UP = alternatives([...NUMBER_WORDS].filter(([, n]) => n >= 10).map(([word]) => word))
const BELOW_TEN = [...NUMBER_WORDS].filter(([, n]) => n < 10).map(([word]) => word).join("|")
/** Not a part of a longer number: "twenty-first", "fifty-fifty", "one hundred and twenty", "Twenty One". */
const FROM_TEN = new RegExp(
  `(?<![\\w-])(?<!\\b(?:hundred|thousand|million|billion)(?: and)? )(${TEN_AND_UP})` +
    `(?!\\w| hundred| thousand| (?:${BELOW_TEN})\\b|-(?:first|second|third|fourth|fifth|sixth|seventh|eighth|ninth|odd|plus|something|${WORDS})\\b)`,
  "gi",
)

function figuresFromTen(ctx: ApTextContext): ApMatch[] {
  return hits(ctx, FROM_TEN).flatMap((m) => {
    if (isSentenceStart(ctx.text, m.index)) return []
    if (!isCapitalized(m[0])) return [at("figures-from-10", m, figure(m[1]))]
    // A capital in the text means a name. In a headline it may be one, so a person decides.
    return ctx.field === "headline" ? [{ ...at("figures-from-10", m, figure(m[1])), level: "review" as const }] : []
  })
}

const OPENING_FIGURE = new RegExp(`(?<![\\w.,$€£¥#+–-])(${FIGURE})(?![\\w)/]|-[A-Z])`, "g")
const YEAR = /^(?:1\d|20)\d\d$/

function sentenceStart(ctx: ApTextContext): ApMatch[] {
  if (ctx.field === "headline" || !/[.!?]["”’)]?\s*$/.test(ctx.text)) return []
  return hits(ctx, OPENING_FIGURE).flatMap((m) => {
    const end = m.index + m[0].length
    const isList = opensLine(ctx.text, m.index) && /^\.\s/.test(ctx.text.slice(end, end + 2))
    if (YEAR.test(m[1]) || isList || !isSentenceStart(ctx.text, m.index)) return []
    return isCapitalized(wordAfter(ctx.text, end)?.word ?? "") ? [] : [at("sentence-start-number", m, null)]
  })
}

export const numberRules: ApMatcher = (ctx) =>
  [percent, money, ages, spellOutSmall, figuresFromTen, sentenceStart].flatMap((rule) => rule(ctx))
