import { findings, fixedAll } from "./helpers.js"

describe("names and titles that need changing", () => {
  it.each([
    ["Jane Doe, Chief Executive Officer of Acme, spoke.", "Jane Doe, chief executive officer of Acme, spoke."],
    ["Jane Doe, Chief People Officer, spoke.", "Jane Doe, chief people officer, spoke."],
    ["Jane Doe, Founder and President of Acme, spoke.", "Jane Doe, founder and president of Acme, spoke."],
    ["Jane Q. Doe, Co-Founder, spoke.", "Jane Q. Doe, co-founder, spoke."],
    ["Acme, Inc. opened.", "Acme Inc. opened."],
    ["Acme, Inc opened.", "Acme Inc. opened."],
    ["Orwell, Ltd. opened.", "Orwell Ltd. opened."],
    ["Then Mr. Smith spoke.", "Then Smith spoke."],
    ["Then Ms. Smith spoke.", "Then Smith spoke."],
  ])("%s", (text, out) => expect(fixedAll(text)).toBe(out))

  it("leaves courtesy titles to a person", () => {
    expect(findings("Then Mr. Smith spoke.")).toMatchObject([{ ruleId: "courtesy-title", level: "review" }])
  })

  it("shows a short form in brackets, with nothing to put in", () => {
    expect(findings("The Federal Communications Commission (FCC) met.")).toMatchObject([
      { ruleId: "bracketed-short-form", level: "review", suggestion: null, quote: "(FCC)" },
    ])
    expect(findings("The Food and Drug Administration (FDA) met.")).toHaveLength(1)
  })

  it("gives no suggestion when part of the title may be a name", () => {
    expect(findings("Jane Doe, Director of North America Sales, spoke.")).toMatchObject([{ ruleId: "title-case-after-name", suggestion: null }])
  })
})

describe("names and titles that are right as they are", () => {
  it.each([
    "Jane Doe, CEO of Acme, spoke.",
    "Jane Doe, chief executive officer, spoke.",
    "Jane Doe\nChief Executive Officer\nAcme",
    "Jane Doe, Chief Executive Officer",
    "At Acme Holdings, President Jane Doe spoke.",
    "Acme (NYSE: ACME) grew.",
    "Acme Corp. (Texas) grew.",
    "Acme LLC and Acme Inc. grew.",
    "Acme is in Denver, Colorado, now.",
  ])("%s", (text) => expect(findings(text)).toEqual([]))

  it("does not check capitals in a headline", () => {
    expect(findings("Jane Doe, Chief Executive Officer, Speaks", "headline")).toEqual([])
  })
})
