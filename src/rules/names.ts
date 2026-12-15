import type { ApMatch, ApMatcher, ApTextContext } from "../types.js"
import { DATELINE_CITIES, JOB_TITLE_WORDS } from "../data.js"
import { countWords, textBefore } from "../text.js"

type Hit = RegExpMatchArray & { index: number }
const hits = (text: string, pattern: RegExp): Hit[] => [...text.matchAll(pattern)] as Hit[]

const COMPANY_END = /\b(?:Inc|LLC|Corp|Ltd|Co|Company|Group|Holdings|Foundation|University|Institute)\.?, $/
const FULL_NAME_BEFORE = /[A-Z][\wÀ-ÿ.'’-]*(?: [A-Z][\wÀ-ÿ.'’-]*)+, $/
const MAX_NAME = 80
const TITLE = /[A-Z][A-Za-z-]*(?:(?: and| &)? [A-Z][A-Za-z-]*)*/g
/** "Chief People Officer": the middle can be anything. */
const CHIEF_OFFICER = /^Chief (?:[A-Z][a-z]+ ){1,2}Officer\b/

/** A signature or a contact line is not a sentence, and keeps its capitals. */
const isSentence = (text: string): boolean =>
  /[.!?]["”’)]*\s*$/.test(text) && (!/\b(?:Inc|Corp|Ltd|Co)\.\s*$/.test(text) || countWords(text) > 8)

/** The job-title words a capitalized run opens with: "Founder and President" out of "Founder and President Jane". */
function leadingTitle(run: string): string {
  const chief = CHIEF_OFFICER.exec(run)?.[0] ?? ""
  const rest = run.slice(chief.length).split(/(?<= )/)
  const words = rest.reduce<{ taken: string[]; open: boolean }>(
    ({ taken, open }, piece) => {
      const word = piece.trim().toLowerCase()
      const fits = open && (word === "" || word === "and" || word === "&" || JOB_TITLE_WORDS.has(word))
      return fits ? { taken: [...taken, piece], open } : { taken, open: false }
    },
    { taken: [], open: true },
  ).taken
  return `${chief}${words.join("")}`.trimEnd().replace(/ (?:and|&)$/, "")
}

/** After these, "of Something" may be a department and not the company, so the capitals can't be settled here. */
const HEADS_A_PART = /\b(?:director|manager|head|vice president)$/i

function titlesAfterNames(ctx: ApTextContext): ApMatch[] {
  if (ctx.field === "headline" || !isSentence(ctx.text)) return []
  return hits(ctx.text, TITLE).flatMap((m) => {
    const before = textBefore(ctx.text, m.index, MAX_NAME)
    if (!before.endsWith(", ") || !FULL_NAME_BEFORE.test(before) || COMPANY_END.test(before)) return []
    const title = leadingTitle(m[0])
    if (title === "") return []
    const end = m.index + title.length
    const after = ctx.text.slice(end)
    // "At Acme Holdings, President Jane Doe": the title goes with the name behind it.
    if (/^(?: and)? [A-Z]/.test(after)) return []
    const unsure = HEADS_A_PART.test(title) && /^ of [A-Z]/.test(after)
    return [{ ruleId: "title-case-after-name", start: m.index, end, suggestion: unsure ? null : title.toLowerCase() }]
  })
}

function courtesyTitles(ctx: ApTextContext): ApMatch[] {
  return hits(ctx.text, /\b(?:Mr|Mrs|Ms)\.? ([A-Z][\wÀ-ÿ'’-]+)/g).map((m) => ({
    ruleId: "courtesy-title",
    start: m.index,
    end: m.index + m[0].length,
    suggestion: m[1],
  }))
}

const SMALL_WORDS = new Set(["of", "and", "the", "for", "in", "on", "to", "&"])

function bracketedShortForms(ctx: ApTextContext): ApMatch[] {
  return hits(ctx.text, /\(([A-Z][A-Z&]{1,7})s?\)/g).flatMap((m) => {
    const letters = m[1].replace(/&/g, "")
    const words = textBefore(ctx.text, m.index).split(/[\s-]+/).filter((w) => w !== "" && !SMALL_WORDS.has(w.toLowerCase()))
    const initials = words.slice(-letters.length).map((w) => w.replace(/^["“(]/, "")[0]?.toUpperCase() ?? "").join("")
    return initials === letters ? [{ ruleId: "bracketed-short-form", start: m.index, end: m.index + m[0].length, suggestion: null }] : []
  })
}

function companySuffixes(ctx: ApTextContext): ApMatch[] {
  return hits(ctx.text, /(?<![\w.])([A-Z0-9][\w&.'’-]*), (?:(Inc|Ltd|Corp)\b\.?|(Co)\.)/g).flatMap((m) =>
    // "Denver, Co." is a badly written Colorado.
    m[3] && DATELINE_CITIES.has(m[1].toUpperCase())
      ? []
      : [{ ruleId: "company-suffix-comma", start: m.index, end: m.index + m[0].length, suggestion: `${m[1]} ${m[2] ?? m[3]}.` }],
  )
}

export const nameRules: ApMatcher = (ctx) =>
  [titlesAfterNames, courtesyTitles, bracketedShortForms, companySuffixes].flatMap((rule) => rule(ctx))
