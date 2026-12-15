import type { ApFinding, ApGrade, ApLevel } from "./types.js"

const POINTS: Record<ApLevel, number> = { fix: 4, review: 1 }
/** One mistake made all through a text is one habit: a rule counts this many times at most. */
const MAX_PER_RULE = 3
/** Longer texts have more room for mistakes, so what is taken off is scaled down to this length. */
const FULL_WEIGHT_WORDS = 400

export function gradeFor(score: number): ApGrade {
  if (score >= 85) return "A"
  if (score >= 70) return "B"
  if (score >= 55) return "C"
  if (score >= 40) return "D"
  return "F"
}

/** 100 is clean. `words` is the length of the text the findings are from. */
export function scoreFindings(findings: readonly Pick<ApFinding, "ruleId" | "level">[], words: number): { score: number; grade: ApGrade } {
  const byRule = findings.reduce<Map<string, number[]>>(
    (map, f) => new Map(map).set(f.ruleId, [...(map.get(f.ruleId) ?? []), POINTS[f.level]]),
    new Map(),
  )
  const taken = [...byRule.values()]
    .map((points) => [...points].sort((a, b) => b - a).slice(0, MAX_PER_RULE))
    .reduce((sum, points) => sum + points.reduce((a, b) => a + b, 0), 0)
  const scaled = words > FULL_WEIGHT_WORDS ? (taken * FULL_WEIGHT_WORDS) / words : taken
  const score = Math.max(0, Math.round(100 - scaled))
  return { score, grade: gradeFor(score) }
}
