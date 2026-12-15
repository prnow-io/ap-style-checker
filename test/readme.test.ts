import fs from "node:fs"
import { AP_RULES, checkText, fixText, scoreText } from "../src/index.js"

const readme = fs.readFileSync("README.md", "utf8")

describe("the README", () => {
  it("lists every rule with its title and level", () => {
    for (const rule of AP_RULES) expect(readme).toContain(`| \`${rule.id}\` | ${rule.title} | ${rule.level} |`)
    expect(readme).toContain(`It has ${AP_RULES.length} rules`)
  })

  it("shows what really comes out", () => {
    const text = "Acme Opens\n\nAcme, Inc. sold 3 saws."
    expect(checkText(text)[1]).toMatchObject({ ruleId: "spell-out-small", start: 28, end: 29, line: 3, column: 17 })
    expect(fixText(text)).toEqual({ text: "Acme Opens\n\nAcme Inc. sold three saws.", fixed: 2 })
    expect(scoreText(text)).toEqual({ score: 92, grade: "A" })
  })
})
