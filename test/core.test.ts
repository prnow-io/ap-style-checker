import { AP_RULES, AP_SOURCES, checkApStyle, countApWords, getApRule, scoreFindings } from "../src/index.js"
import type { ApFinding, ApLevel } from "../src/index.js"
import { isSentenceStart, quoteRanges } from "../src/text.js"
import { findings } from "./helpers.js"

const f = (ruleId: string, level: ApLevel): ApFinding => ({
  id: `${ruleId}:body:0:0`, ruleId, field: "body", block: 0, start: 0, end: 1, quote: "x", suggestion: null, level,
})

describe("what is checked and what is left alone", () => {
  it("keeps positions right across non-breaking spaces", () => {
    const [hit] = findings("Our health care team grew.")
    expect(hit.quote).toBe("health care")
    expect(hit.suggestion).toBe("healthcare")
    expect(hit.start).toBe(4)
  })

  it("never touches words inside a direct quote", () => {
    expect(findings("“Our health care team grew,” she said.")).toEqual([])
    expect(findings('"Our health care team grew," she said.')).toEqual([])
  })

  it("still checks the words after the quote", () => {
    expect(findings('"We grew," said the health care team.')).toHaveLength(1)
  })

  it("protects a quote left open to the end of the paragraph", () => {
    expect(findings("“Our health care team grew. We send e-mail daily.")).toEqual([])
  })

  it("protects the start of a paragraph that only closes a quote", () => {
    expect(findings("Our health care team grew,” she said.")).toEqual([])
  })

  it("does not read an inch mark as a quote", () => {
    expect(findings('The 5" screen suits health care staff.')).toHaveLength(1)
  })

  it("leaves web and email addresses, handles and hashtags alone", () => {
    expect(findings("Visit https://web-site.com/e-mail or e-mail@acme.com or web-site.org now.")).toEqual([])
    expect(findings("Follow #alright and @alright now.")).toEqual([])
  })

  it("orders findings by headline, summary, then body", () => {
    const list = checkApStyle({ headline: "Alright for e-mail", summary: "Our web site.", blocks: ["Send e-mail.", "On our web site."] })
    expect(list.map((x) => `${x.field}${x.block}`)).toEqual(["headline0", "headline0", "summary0", "body0", "body1"])
  })

  it("gives each finding its own id", () => {
    const list = findings("Send e-mail, then more e-mail.")
    expect(new Set(list.map((x) => x.id)).size).toBe(2)
  })
})

describe("quoteRanges", () => {
  it("returns the inside of each quote", () => {
    const text = "“One,” she said. \"Two.\""
    expect(quoteRanges(text).map((r) => text.slice(r.start, r.end))).toEqual(["One,", "Two."])
  })
})

describe("isSentenceStart", () => {
  const at = (text: string, word: string) => isSentenceStart(text, text.indexOf(word))
  it("knows a start from an abbreviation", () => {
    expect(at("We grew. Twelve came.", "Twelve")).toBe(true)
    expect(at("Acme Inc. twelve came.", "twelve")).toBe(false)
    expect(at("“Twelve came.”", "Twelve")).toBe(true)
    expect(at("We saw Twelve.", "Twelve")).toBe(false)
  })
  it("counts the first word after a dateline", () => {
    expect(at("AUSTIN, Texas, Dec. 15, 2026 — Twelve came.", "Twelve")).toBe(true)
  })
})

describe("the rule list", () => {
  it("has a source, a group and our own explanation for every rule", () => {
    expect(AP_RULES).toHaveLength(26)
    expect(new Set(AP_RULES.map((r) => r.id)).size).toBe(26)
    for (const rule of AP_RULES) {
      expect(rule.title).not.toMatch(/\.$/)
      expect(rule.sources.length).toBeGreaterThan(0)
      rule.sources.forEach((id) => expect(AP_SOURCES[id].url).toMatch(/^https:\/\//))
      expect(rule.why.length).toBeGreaterThan(20)
    }
    expect(getApRule("word-spelling")?.group).toBe("Words")
    expect(getApRule("nope")).toBeNull()
  })
})

describe("score", () => {
  it.each([
    [[f("a", "fix")], 100, 96],
    [[f("a", "review")], 100, 99],
    [[f("a", "fix"), f("a", "fix"), f("a", "fix"), f("a", "fix")], 100, 88],
    [[f("a", "fix"), f("b", "fix"), f("c", "fix"), f("d", "fix"), f("e", "fix")], 800, 90],
    [[], 0, 100],
  ])("scores case %#", (list, words, score) => expect(scoreFindings(list, words).score).toBe(score))

  it("never goes below zero", () => {
    const many = Array.from({ length: 30 }, (_, i) => f(`r${i}`, "fix"))
    expect(scoreFindings(many, 100)).toEqual({ score: 0, grade: "F" })
  })

  it("grades at 85, 70, 55 and 40", () => {
    // n reviews of different rules take n points
    const gradeAt = (score: number) => scoreFindings(Array.from({ length: 100 - score }, (_, i) => f(`r${i}`, "review")), 100).grade
    expect([85, 84, 70, 69, 55, 54, 40, 39].map(gradeAt).join("")).toBe("ABBCCDDF")
  })

  it("counts the words of the whole text", () => {
    expect(countApWords({ headline: "Acme Opens", summary: "", blocks: ["One two three.", "Four."] })).toBe(6)
  })
})
