import type { ApMatch, ApMatcher, ApRange, ApTextContext } from "../types.js"
import { DATELINE_CITIES, MONTHS, US_STATES, alternatives, findState } from "../data.js"
import { overlaps, plainText, textBefore } from "../text.js"
import { withApDates } from "./dates.js"

type Hit = RegExpMatchArray & { index: number }
const hits = (text: string, pattern: RegExp): Hit[] => [...text.matchAll(pattern)] as Hit[]

const MONTH = alternatives(MONTHS.flatMap((m) => [m.name, ...m.short]))
const DATE = `(?:${MONTH})\\.? \\d{1,2}(?:st|nd|rd|th)?(?:,? \\d{4})?`
const PLACE = "[A-Z][A-Za-zÀ-ÿ.'’-]*(?: [A-Z][A-Za-zÀ-ÿ.'’-]*){0,3}"
const TAG = "(?: ?(?:/[^/]{2,40}/|\\([A-Z][A-Z ]{2,40}\\)))"
const DATELINE = new RegExp(`^(\\s*)(${PLACE})(?:, (${PLACE}))?((?:,? \\(?${DATE}\\)?,?)?${TAG}?)(?: ?(—|–|--) ?| +- +)`)

const ABROAD =
  /^(?:U\.?K\.?|England|Scotland|Wales|Ireland|Canada|Germany|France|Spain|Italy|Portugal|Netherlands|Belgium|Switzerland|Austria|Sweden|Norway|Denmark|Finland|Poland|Israel|UAE|India|China|Japan|Singapore|Australia|New Zealand|Brazil|Mexico|South Africa|Nigeria|Kenya)$/

export interface ApDateline extends ApRange {
  suggestion: string
  /** It has a date, or a city in capitals with its state. Without either it may be any few words before a dash. */
  isCertain: boolean
}

/** The dateline that opens a release, written the AP way. Null when the text does not start with one. */
export function readDateline(text: string): ApDateline | null {
  const m = DATELINE.exec(text)
  if (!m) return null
  const [whole, indent, place, second, middle] = m
  const city = place.toUpperCase()
  const state = second ? findState(second) : undefined
  const looksRight =
    state !== undefined || middle.trim() !== "" || (second ? ABROAD.test(second) : (place === city && place.length > 2) || DATELINE_CITIES.has(city))
  if (!looksRight) return null
  const alone = state && DATELINE_CITIES.get(city) === state.postal
  const region = !second || alone ? "" : `, ${state ? state.ap : second}`
  const end = whole.trimEnd().length
  const space = whole.length > end || whole.length === text.length ? "" : " "
  const suggestion = `${city}${region}${withApDates(middle).trimEnd()} —${space}`
  return { start: indent.length, end, suggestion, isCertain: /\d/.test(middle) || (state !== undefined && place === city) }
}

/**
 * Datelines written in another way, whose order is left alone. Datelines keep the short states. Two cities:
 * "ARMONK, N.Y. and SUNNYVALE, Calif., June 4, 2026 —", and what some newswires print: "SAN JOSE, CA / SOMEWIRE /" and
 * "SAN JOSE, CA, UNITED STATES, June 4, 2026 /SomeWire.com/". Last, a date with no dash behind it:
 * "SPRINGFIELD, Va., Dec. 15, 2026. A call to".
 */
const OTHER_DATELINES = [
  /^\s*[A-Z][A-Z .'’-]{2,}, [^—–\n]{2,20}? (?:and|&) [A-Z][A-Z .'’-]{2,}, [^—–\n]{0,60}?(?=—|–|--| - )/,
  /^\s*[A-Z][\w .'’-]{2,40}, [^—–\n/]{2,60}\/ ?[A-Za-z][\w. ]{2,30} ?\//,
  new RegExp(`^\\s*${PLACE}, [A-Z][A-Za-z. ]{1,14},? \\(?(?:${MONTH})\\.? \\d{1,4}\\b`),
]
const otherDatelineEnd = (text: string): number => Math.max(...OTHER_DATELINES.map((pattern) => pattern.exec(text)?.[0].length ?? 0))

/** How many paragraphs of highlights may stand above the dateline. */
const MAX_HIGHLIGHTS = 8

/** Where the release begins: the first paragraph, or the first one below it that surely has a dateline. */
export function findOpening(blocks: readonly string[]): number {
  const at = blocks
    .slice(0, MAX_HIGHLIGHTS + 1)
    .map(plainText)
    .findIndex((text, i) => otherDatelineEnd(text) > 0 || (i === 0 ? readDateline(text) !== null : readDateline(text)?.isCertain === true))
  return Math.max(0, at)
}

function dateline(ctx: ApTextContext): ApMatch[] {
  if (!ctx.isOpening) return []
  const found = readDateline(ctx.text)
  if (!found || ctx.text.slice(found.start, found.end) === found.suggestion) return []
  return [{ ruleId: "dateline", start: found.start, end: found.end, suggestion: found.suggestion }]
}

const POSTAL = US_STATES.map((s) => s.postal).join("|")
const SHORT = US_STATES.filter((s) => s.ap !== s.name && s.ap !== "D.C.")
  .map((s) => s.ap.replace(/\./g, "\\."))
  .join("|")
const CITY_STATE = new RegExp(`(?<=[A-Z][A-Za-zÀ-ÿ.'’]*, )(?:(${POSTAL})(?![\\w.&])|(?:${SHORT}))`, "g")
/** After a person's name these say what that person is: "Jane Doe, MD". */
const CREDENTIALS = new Set(["MD", "PA", "MA", "MS", "ND", "DC"])
/** Short words and other short forms: "HR, IT, OR", "Yes, OK". */
const ALSO_WORDS = new Set("OR OK AL DE CA IN ME HI OH CO ID LA AR VA MT NE CT GA SD IL".split(" "))
const CITY = "\\s(?:[A-Z][\\w.'’-]*\\s){0,2}[A-Z][\\w.'’-]*, $"
const IN_A_CITY = new RegExp(`\\b(?:in|near|outside|around)${CITY}`)
const AT_A_CITY = new RegExp(`\\b(?:in|from|near|of|at|to|outside|around|for|serving)${CITY}`)
/** The same two letters stand for a country here. */
const ABROAD_CITIES: Record<string, RegExp> = {
  CA: /\b(?:Toronto|Vancouver|Montr[eé]al|Ottawa|Calgary|Edmonton|Winnipeg|Mississauga|Halifax|Qu[eé]bec(?: City)?|Waterloo|Kitchener|Markham|Brampton|Burnaby|Regina|Saskatoon), $/,
  DE: /\b(?:Berlin|Munich|Hamburg|Frankfurt|Cologne|Stuttgart|D[uü]sseldorf|Leipzig|Dresden|Bonn|Hanover|Nuremberg), $/,
  IN: /\b(?:Mumbai|Delhi|Bangalore|Bengaluru|Hyderabad|Chennai|Pune|Kolkata|Gurgaon|Gurugram|Noida|Ahmedabad), $/,
  IL: /\b(?:Tel Aviv|Jerusalem|Haifa|Herzliya), $/,
  CO: /\b(?:Bogot[aá]|Medell[ií]n|Cali|Cartagena), $/,
  AR: /\b(?:Buenos Aires|C[oó]rdoba|Rosario), $/,
  ID: /\b(?:Jakarta|Bali|Surabaya), $/,
  MA: /\b(?:Casablanca|Rabat|Marrakesh|Marrakech|Tangier), $/,
  TN: /\bTunis, $/,
  MT: /\bValletta, $/,
  AZ: /\bBaku, $/,
  AL: /\bTirana, $/,
}

/** Whether the two letters behind a capitalized word are a state there. */
function isStateThere(text: string, start: number, end: number, postal: string): boolean {
  const before = textBefore(text, start)
  if (ABROAD_CITIES[postal]?.test(before) || !/[a-zà-ÿ][\w.'’-]*, $/.test(before)) return false
  if (CREDENTIALS.has(postal)) return IN_A_CITY.test(before) || isKnownCity(before, postal)
  if (!ALSO_WORDS.has(postal)) return true
  const after = text.slice(end, end + 8)
  return AT_A_CITY.test(before) || after.startsWith("-based") || (/\([A-Z][^()]{1,40}, $/.test(before) && after.startsWith(")")) || isKnownCity(before, postal)
}

const isKnownCity = (before: string, postal: string): boolean =>
  [...DATELINE_CITIES].some(([city, state]) => state === postal && before.toUpperCase().endsWith(`${city}, `))

const isMostlyCapitals = (text: string): boolean => {
  const letters = text.replace(/[^A-Za-z]/g, "")
  return letters.length > 0 && letters.replace(/[^A-Z]/g, "").length / letters.length >= 0.7
}

function states(ctx: ApTextContext): ApMatch[] {
  if (isMostlyCapitals(ctx.text)) return []
  const datelineEnd = ctx.isOpening ? otherDatelineEnd(ctx.text) : 0
  const opening = ctx.isOpening ? readDateline(ctx.text) : null
  return hits(ctx.text, CITY_STATE).flatMap((m) => {
    const range = { start: m.index, end: m.index + m[0].length }
    const after = ctx.text.slice(range.end)
    const state = findState(m[0])
    if (!state || /^\s+\d{5}/.test(after) || (opening && overlaps(opening, range))) return []
    if (range.end <= datelineEnd) return m[0] === state.ap || isKnownCity(textBefore(ctx.text, m.index), state.postal) ? [] : [{ ruleId: "state-name", ...range, suggestion: state.ap }]
    if (m[1] && !isStateThere(ctx.text, range.start, range.end, m[1])) return []
    const name = state.postal === "DC" ? "D.C." : state.name
    // The period of "Calif." can also end the sentence, and the full name has none.
    const endsSentence = m[0].endsWith(".") && /^["”’)]*(?:\s*$| +["“‘(]?[A-Z])/.test(after)
    return [{ ruleId: "state-name", ...range, suggestion: `${name}${endsSentence ? "." : ""}`, ...(ctx.field === "headline" ? { level: "review" as const } : {}) }]
  })
}

const DIRECTIONS: Record<string, string> = { North: "N.", South: "S.", East: "E.", West: "W." }
const ROADS: Record<string, string> = { Street: "St.", Avenue: "Ave.", Boulevard: "Blvd." }
const ADDRESS =
  /(?<![\w.,$#-])(\d{1,5}) (?:(North|South|East|West) )?((?:[A-Z][A-Za-z'’]*|\d{1,3}(?:st|nd|rd|th))(?: [A-Z][A-Za-z'’]*){0,2}?) (Street|Avenue|Boulevard|Road|Drive|Lane|Way|Court|Place)\b(\.?)/g
/** What can follow an address. "7 Wall Street analysts" is not one. */
const AFTER_ADDRESS = /^(?:$|[,;:)"”]|\s*$|\s+[("“]|\.?\s+(?:(?:in|at|on|and|near|to|for|from|is|was|will|today|this|next|where|which|with|after|before|until|starting|by)\b|(?:Suite|Floor|Room|Unit)\b))/

function addresses(ctx: ApTextContext): ApMatch[] {
  return hits(ctx.text, ADDRESS).flatMap((m) => {
    const [whole, number, direction, street, road, period] = m
    const end = m.index + whole.length
    const after = ctx.text.slice(end)
    if (/\b(?:in|since|by|during|until)\s$/i.test(textBefore(ctx.text, m.index)) && number.length === 4) return []
    if (!period && !AFTER_ADDRESS.test(after)) return []
    const short = ROADS[road]
    const suggestion = [number, direction && DIRECTIONS[direction], street, short ?? `${road}${period}`].filter(Boolean).join(" ")
    return suggestion === whole ? [] : [{ ruleId: "street-address", start: m.index, end, suggestion }]
  })
}

export const placeRules: ApMatcher = (ctx) => [dateline, states, addresses].flatMap((rule) => rule(ctx))
