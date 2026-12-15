import { findings, fixedAll, leadFindings } from "./helpers.js"

describe("punctuation that needs changing", () => {
  it.each([
    ["Flags are red, yellow, and blue.", "Flags are red, yellow and blue."],
    ["Pick red, yellow, or blue.", "Pick red, yellow or blue."],
    ["It is “done”, she said.", "It is “done,” she said."],
    ['He called it "new".', 'He called it "new."'],
    ["It is fast—and cheap.", "It is fast — and cheap."],
    ["It is fast—and—cheap.", "It is fast — and — cheap."],
    ["It is fast -- and cheap.", "It is fast — and cheap."],
    ["It is fast – and cheap.", "It is fast — and cheap."],
    ["It opened in 2026 – a year early.", "It opened in 2026 — a year early."],
    ["It is fast --and cheap.", "It is fast — and cheap."],
    ["It is fast...and cheap.", "It is fast ... and cheap."],
    ["It is fast… and cheap.", "It is fast ... and cheap."],
  ])("%s", (text, out) => expect(fixedAll(text)).toBe(out))

  it("leaves the list comma to a person", () => {
    expect(findings("Flags are red, yellow, and blue.")).toMatchObject([{ ruleId: "serial-comma", level: "review" }])
  })
  it("shows brackets in a quote and exclamation marks, with nothing to put in", () => {
    expect(findings("“[The team] won,” he said.")).toMatchObject([{ ruleId: "brackets-in-quote", level: "review", suggestion: null }])
    expect(findings("We did it!")).toMatchObject([{ ruleId: "exclamation-mark", level: "review", suggestion: null }])
  })
})

describe("punctuation that is right as it is", () => {
  it.each([
    "Offices run 10–12 hours.",
    // A range, not a pause.
    "It runs Dec. 15 – Dec. 20 in Austin.",
    "Doors are open 9 a.m. – 5 p.m. on Monday.",
    "Doors are open Monday – Friday.",
    "Doors are open 9 a.m. – noon.",
    "Tickets are $5 – $10 each, or 5% – 10% off.",
    "It ran June – August.",
    "It is “done”...",
    "On Dec. 15, 2026, and after, Acme grew.",
    "It is in Austin, Texas, and Boston.",
    "Jane Doe, president, and John Roe spoke.",
    "Acme, the toolmaker, and Beta grew.",
    "Yahoo! said it grew.",
    "“Really?” she asked.",
    "“We won!” she said.",
    "Wait ... what happened?",
    "It is fast — and cheap.",
    "The Dallas–Fort Worth area grew.",
    "It is “done,” she said.",
    "Read [1] for more.",
  ])("%s", (text) => expect(findings(text)).toEqual([]))

  it("does not read the dateline's dash twice", () => {
    expect(leadFindings("AUSTIN, Texas— Acme opened.").map((f) => f.ruleId)).toEqual(["dateline"])
  })
})
