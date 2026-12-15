import type { ApMatch, ApMatcher, ApTextContext } from "../types.js"
import { isCapitalized, isNameWord, isSentenceStart, wordAfter, wordBefore } from "../text.js"

const ruleId = "word-spelling"

/** The replacement with the capital it needs: at a sentence start, and in a title-case headline. */
function withCase(ctx: ApTextContext, start: number, original: string, replacement: string): string {
  const keep = isCapitalized(original) && (ctx.field === "headline" || isSentenceStart(ctx.text, start))
  return keep ? replacement[0].toUpperCase() + replacement.slice(1) : replacement
}

function each(ctx: ApTextContext, pattern: RegExp, suggest: (m: RegExpMatchArray & { index: number }) => string | null): ApMatch[] {
  return [...ctx.text.matchAll(pattern)].flatMap((m) => {
    const suggestion = suggest(m as RegExpMatchArray & { index: number })
    return suggestion === null ? [] : [{ ruleId, start: m.index, end: m.index + m[0].length, suggestion }]
  })
}

export const wordRules: ApMatcher = (ctx) => [
  ...each(ctx, /\bhealth[ -](care)\b/gi, (m) =>
    // Both words capitalized is a name, or a headline's own capitals.
    isCapitalized(m[0]) && isCapitalized(m[1]) ? null : withCase(ctx, m.index, m[0], "healthcare"),
  ),
  ...each(ctx, /\be-mail(s|ed|ing)?\b/gi, (m) => withCase(ctx, m.index, m[0], `email${(m[1] ?? "").toLowerCase()}`)),
  ...each(ctx, /\bweb[ -]site(s)?\b/gi, (m) => withCase(ctx, m.index, m[0], `website${(m[1] ?? "").toLowerCase()}`)),
  ...each(ctx, /\bInternet\b/g, (m) => {
    const end = m.index + m[0].length
    const inName = isNameWord(ctx.text, wordBefore(ctx.text, m.index)) || isCapitalized(wordAfter(ctx.text, end)?.word ?? "")
    if (inName || ctx.field === "headline" || isSentenceStart(ctx.text, m.index)) return null
    return ctx.text.startsWith(" of Things", end) ? null : "internet"
  }),
  ...each(ctx, /\balright\b/gi, (m) => withCase(ctx, m.index, m[0], "all right")),
]
