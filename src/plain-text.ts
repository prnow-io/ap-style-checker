import { getApRule } from "./catalog.js"
import { checkApStyle } from "./check.js"
import { scoreFindings } from "./score.js"
import { countApWords } from "./text.js"
import type { ApDoc, ApFinding, ApGrade, ApLevel, ApRange } from "./types.js"

/** A finding in a plain text, with its place in that text. */
export interface ApTextFinding extends ApRange {
  ruleId: string
  /** "fix" is clearly wrong. "review" is often wrong, and a person decides. */
  level: ApLevel
  title: string
  why: string
  /** The characters as they are in the text. */
  quote: string
  /** What to write instead. Null when nothing certain can be put in. */
  suggestion: string | null
  /** Both count from 1. */
  line: number
  column: number
}

interface Part {
  text: string
  start: number
}

/** "FOR IMMEDIATE RELEASE" and the like stand above the headline. */
const MARKER = /^(?:for immediate release|press release|news release|media release)\s*[:.]?$/i
const LIST_ITEM = /^(?:[-*•–—]|\d{1,2}[.)])\s/
/** A text wrapped at a fixed width has lines that are all about as long. */
const WRAPPED_LINE = { min: 50, max: 100 }
const MAX_HEADLINE = 300

const endsSentence = (text: string): boolean => /\.["”’)]*$/.test(text) && !/\b(?:Inc|Corp|Ltd|Co|Jr|Sr|U\.S|U\.K)\.$/.test(text)

/** The lines of a text in groups, cut at the empty lines. */
function readGroups(text: string): Part[][] {
  const lines = [...text.matchAll(/[^\r\n]*(?:\r\n|\r|\n|$)/g)].map((m) => {
    const line = m[0].replace(/[\r\n]+$/, "")
    return { text: line.trim(), start: m.index + line.length - line.trimStart().length }
  })
  const groups: Part[][] = [[]]
  for (const line of lines) {
    if (line.text === "") groups.push([])
    else groups[groups.length - 1].push(line)
  }
  return groups.filter((group) => group.length > 0)
}

/** Whether these lines are one paragraph, wrapped at a fixed width. */
function isWrapped(group: readonly Part[]): boolean {
  return (
    group.length > 1 &&
    group.every((line, i) => line.text.length <= WRAPPED_LINE.max && !LIST_ITEM.test(line.text) && (i === group.length - 1 || line.text.length >= WRAPPED_LINE.min))
  )
}

/** One paragraph out of wrapped lines. Each line end becomes as many spaces, so that every position still holds. */
function join(text: string, group: readonly Part[]): Part {
  const last = group[group.length - 1]
  const start = group[0].start
  return { text: text.slice(start, last.start + last.text.length).replace(/[\r\n]/g, " "), start }
}

/** A plain text as a release, and where in the text each part starts. */
export function readRelease(text: string): { doc: ApDoc; headlineStart: number; blockStarts: number[] } {
  const groups = readGroups(text).map((group) => (isWrapped(group) ? [join(text, group)] : group))
  const parts = groups.flat()
  const at = parts.findIndex((part) => !MARKER.test(part.text))
  const candidate = at >= 0 && at < parts.length - 1 ? parts[at] : null
  const headline = candidate && candidate.text.length <= MAX_HEADLINE && !endsSentence(candidate.text) ? candidate : null
  const blocks = parts.filter((part) => part !== headline)
  return {
    doc: { headline: headline?.text ?? "", summary: "", blocks: blocks.map((part) => part.text) },
    headlineStart: headline?.start ?? 0,
    blockStarts: blocks.map((part) => part.start),
  }
}

/** Where each line of the text starts. */
const lineStarts = (text: string): number[] => [0, ...[...text.matchAll(/\r\n|\r|\n/g)].map((m) => m.index + m[0].length)]

/** Findings come in reading order, so each one is looked for from the line of the one before it. */
function addPlaces(text: string, findings: readonly Omit<ApTextFinding, "line" | "column">[]): ApTextFinding[] {
  const starts = lineStarts(text)
  let line = 0
  return findings.map((f) => {
    while (line + 1 < starts.length && starts[line + 1] <= f.start) line += 1
    return { ...f, line: line + 1, column: f.start - starts[line] + 1 }
  })
}

/** Every mistake in a plain text, in reading order. The headline is told from the paragraphs by how it looks. */
export function checkText(text: string): ApTextFinding[] {
  const { doc, headlineStart, blockStarts } = readRelease(text)
  const inText = (f: ApFinding): Omit<ApTextFinding, "line" | "column"> => {
    const start = (f.field === "headline" ? headlineStart : blockStarts[f.block]) + f.start
    const end = start + f.end - f.start
    const rule = getApRule(f.ruleId)
    return {
      ruleId: f.ruleId,
      level: f.level,
      title: rule?.title ?? f.ruleId,
      why: rule?.why ?? "",
      quote: text.slice(start, end),
      suggestion: f.suggestion,
      start,
      end,
    }
  }
  return addPlaces(text, checkApStyle(doc).map(inText).sort((a, b) => a.start - b.start))
}

/** 100 is clean. Give the findings when you already have them, so that the text is not checked again. */
export function scoreText(text: string, findings: readonly ApTextFinding[] = checkText(text)): { score: number; grade: ApGrade } {
  return scoreFindings(findings, countApWords(readRelease(text).doc))
}

/** Putting one correction in can bring up another one, on words the first one held. */
const MAX_PASSES = 5

/** The text with every sure correction put in. What a person has to decide is left as it is. */
export function fixText(text: string): { text: string; fixed: number } {
  let result = { text, fixed: 0 }
  for (let pass = 0; pass < MAX_PASSES; pass += 1) {
    const sure = checkText(result.text).filter((f) => f.level === "fix" && f.suggestion !== null)
    if (sure.length === 0) break
    const fixed = sure.reduceRight((out, f) => out.slice(0, f.start) + f.suggestion + out.slice(f.end), result.text)
    result = { text: fixed, fixed: result.fixed + sure.length }
  }
  return result
}
