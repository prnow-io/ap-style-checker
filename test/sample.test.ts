import { checkApStyle, countApWords, scoreFindings } from "../src/index.js"

it("reads a whole release", () => {
  const doc = {
    headline: "Acme, Inc. Opens 3 New Offices in Austin, TX",
    summary: "",
    blocks: ["AUSTIN, TX, December 15th, 2026 — Acme, Inc. today opened 3 offices.", "Jane Doe, Chief Executive Officer, spoke."],
  }
  const list = checkApStyle(doc)
  expect(list.map((x) => `${x.field}:${x.ruleId}`)).toEqual([
    "headline:company-suffix-comma",
    "headline:state-name",
    "body:dateline",
    "body:company-suffix-comma",
    "body:spell-out-small",
    "body:title-case-after-name",
  ])
  expect(scoreFindings(list, countApWords(doc))).toEqual({ score: 79, grade: "B" })
})
