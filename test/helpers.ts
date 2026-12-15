import { checkApStyle, type ApField, type ApFinding } from "../src/index.js"

const LEAD = "Acme makes tools for builders."

/** Every finding on one text. Body text goes in the second paragraph, so it is never read as a dateline. */
export function findings(text: string, field: ApField = "body"): ApFinding[] {
  const doc = {
    headline: field === "headline" ? text : "",
    summary: field === "summary" ? text : "",
    blocks: field === "body" ? [LEAD, text] : [LEAD],
  }
  return checkApStyle(doc).filter((f) => f.field === field)
}

/** Findings on a text that opens the release, where a dateline is expected. */
export function leadFindings(text: string): ApFinding[] {
  return checkApStyle({ headline: "", summary: "", blocks: [text] })
}

/** The text with the given suggestions put in, last one first so the positions hold. */
export function applyAll(text: string, list: readonly ApFinding[]): string {
  return [...list]
    .sort((a, b) => b.start - a.start)
    .reduce((out, f) => (f.suggestion === null ? out : out.slice(0, f.start) + f.suggestion + out.slice(f.end)), text)
}

export const fixed = (text: string, ruleId: string, field: ApField = "body"): string =>
  applyAll(text, findings(text, field).filter((f) => f.ruleId === ruleId))

export const fixedAll = (text: string, field: ApField = "body"): string => applyAll(text, findings(text, field))
