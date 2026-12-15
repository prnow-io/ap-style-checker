import { AP_RULES, getApRule } from "./catalog.js"
import { addressRanges, overlaps, plainText, quoteRanges } from "./text.js"
import type { ApDoc, ApField, ApFinding, ApMatch, ApMatcher, ApTextContext } from "./types.js"
import { dateRules } from "./rules/dates.js"
import { nameRules } from "./rules/names.js"
import { numberRules } from "./rules/numbers.js"
import { findOpening, placeRules } from "./rules/places.js"
import { punctuationRules } from "./rules/punctuation.js"
import { wordRules } from "./rules/words.js"

const MATCHERS: readonly ApMatcher[] = [numberRules, dateRules, placeRules, nameRules, punctuationRules, wordRules]

/** These look at the marks of a quote, not at the words the person said. */
const MAY_TOUCH_QUOTES: ReadonlySet<string> = new Set(["quote-punctuation", "brackets-in-quote"])

const ORDER: ReadonlyMap<string, number> = new Map(AP_RULES.map((rule, i) => [rule.id, i]))
const orderOf = (match: ApMatch) => ORDER.get(match.ruleId) ?? AP_RULES.length

/** Of two findings on the same words the longer one stays; of the same length, the one listed first. */
function withoutOverlaps(matches: readonly ApMatch[]): ApMatch[] {
  const byPriority = [...matches].sort((a, b) => b.end - b.start - (a.end - a.start) || orderOf(a) - orderOf(b) || a.start - b.start)
  const taken = new Set<number>()
  const kept = byPriority.filter((m) => {
    const places = Array.from({ length: m.end - m.start }, (_, i) => m.start + i)
    if (places.some((place) => taken.has(place))) return false
    places.forEach((place) => taken.add(place))
    return true
  })
  return kept.sort((a, b) => a.start - b.start)
}

function checkText(original: string, field: ApField, block: number, isOpening = false): ApFinding[] {
  const text = plainText(original)
  if (text.trim() === "") return []
  const ctx: ApTextContext = { text, field, block, isOpening, quotes: quoteRanges(text), protectedRanges: addressRanges(text) }
  const allowed = MATCHERS.flatMap((matcher) => matcher(ctx)).filter(
    (m) =>
      !ctx.protectedRanges.some((range) => overlaps(m, range)) &&
      (MAY_TOUCH_QUOTES.has(m.ruleId) || !ctx.quotes.some((range) => overlaps(m, range))),
  )
  return withoutOverlaps(allowed).map((m) => ({
    id: `${m.ruleId}:${field}:${block}:${m.start}`,
    ruleId: m.ruleId,
    ...(m.also?.length ? { also: m.also } : {}),
    field,
    block,
    start: m.start,
    end: m.end,
    quote: original.slice(m.start, m.end),
    suggestion: m.suggestion,
    level: m.level ?? getApRule(m.ruleId)?.level ?? "review",
  }))
}

/** Every mistake the rules find: headline first, then the summary, then the paragraphs in order. */
export function checkApStyle(doc: ApDoc): ApFinding[] {
  const opening = findOpening(doc.blocks)
  return [
    ...checkText(doc.headline, "headline", 0),
    ...checkText(doc.summary, "summary", 0),
    ...doc.blocks.flatMap((text, i) => checkText(text, "body", i, i === opening)),
  ]
}
