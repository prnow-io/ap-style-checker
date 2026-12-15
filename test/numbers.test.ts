import { findings, fixed, fixedAll } from "./helpers.js"

describe("numbers that need changing", () => {
  it.each([
    // spell-out-small
    ["Acme opened 3 offices and hired 9 people.", "Acme opened three offices and hired nine people."],
    ["The 3 offices opened.", "The three offices opened."],
    ["3 offices opened.", "Three offices opened."],
    ["It took 5 years.", "It took five years."],
    // figures-from-10
    ["Acme opened twelve offices.", "Acme opened 12 offices."],
    ["It hired twenty-five engineers.", "It hired 25 engineers."],
    ["It is a twelve-month plan.", "It is a 12-month plan."],
    // percent-sign
    ["Sales rose 5 percent.", "Sales rose 5%."],
    ["Sales rose five percent.", "Sales rose 5%."],
    ["Sales rose 5 to 10 percent.", "Sales rose 5% to 10%."],
    ["Sales rose 5 %.", "Sales rose 5%."],
    ["Sales rose 2.5 per cent.", "Sales rose 2.5%."],
    ["Sales rose between 5 and 10 percent.", "Sales rose between 5% and 10%."],
    ["It has 3 or more offices and 7 of its stores.", "It has three or more offices and seven of its stores."],
    ["A crew of twenty-something hired nine to eleven people.", "A crew of twenty-something hired nine to 11 people."],
    // money
    ["It raised $5 million dollars.", "It raised $5 million."],
    ["It raised $3,000,000 in cash.", "It raised $3 million in cash."],
    ["It raised $3,500,000 in cash.", "It raised $3.5 million in cash."],
    ["It raised $2,000,000,000 in cash.", "It raised $2 billion in cash."],
    ["It raised 5 million dollars.", "It raised $5 million."],
    ["It costs 20 dollars.", "It costs $20."],
    // ages
    ["The 21 year old founder spoke.", "The 21-year-old founder spoke."],
    ["The 21-year old founder spoke.", "The 21-year-old founder spoke."],
    ["The founder is 21-years-old.", "The founder is 21 years old."],
  ])("%s", (text, out) => expect(fixedAll(text)).toBe(out))

  it("names the rule behind each change", () => {
    const rule = (text: string) => findings(text).map((f) => f.ruleId)
    expect(rule("Acme opened 3 offices.")).toEqual(["spell-out-small"])
    expect(rule("Acme opened twelve offices.")).toEqual(["figures-from-10"])
    expect(rule("Sales rose 5 percent.")).toEqual(["percent-sign"])
    expect(rule("It raised $5 million dollars.")).toEqual(["money"])
    expect(rule("The 21 year old founder spoke.")).toEqual(["ages"])
  })
})

describe("numbers that are right as they are", () => {
  it.each([
    // Found on published releases: dates after a short month, and a model number with a non-breaking hyphen.
    "It runs from Nov. 1 through Jan. 2 and again on Dec. 4 and 5 in stores.",
    "Beginning Feb. 1, 2027, members earn more.",
    "The 737\u20118 and the 787\u20119 join the fleet.",
    "It is in Vol. 2 of the series.",
    // A small number that goes with another one, or with what it counts.
    "Doors are open from 3 to 5 p.m. on Monday.",
    "It is for ages of 5 and 12, and kids 5 and under get in free.",
    "It is rated 4 out of 5 by 3 of 5 doctors.",
    "It cut Scope 1 and 2 emissions and runs on Windows 8 and 9.",
    "Grades 1 through 5 and chapters 1, 2 and 3 are covered.",
    "The print is 5 x 7 inches with 2 or 3 inches of border.",
    "We meet at 9 o'clock and at 9 o’clock.",
    "Her son, 5, and her daughter, 8, came along.",
    "Meet us at gate 4 or booth 7 in season 2.",
    "Add 2 cups of milk and 3 tablespoons of sugar.",
    "It scored 9 in the test, a rating of 4 in all.",
    // Number words that are part of a longer one.
    "It is a twenty-first century plan with a fifty-fifty split.",
    "It hired one hundred and twenty people.",
    "Studio 3 hired 7-Eleven and Forever 21 as clients.",
    "Version 3 runs on iOS 9.",
    "It ships in phase 2 and version 3.",
    "She is 9 years old and 5 feet tall.",
    "It is open to ages 5 and 7.",
    "It raised $1,234,567 and $3 million.",
    "It won 3-1 and grew 3.5 times.",
    "It is rated 4.8 out of 5.",
    "Twelve offices opened.",
    "2026 was a good year.",
    "The share fell 2 percentage points.",
    "The plan covers 8 million people.",
    "A 5% rise followed.",
    "Call 1 (800) 555-0100 or 1 800 555 0100.",
    "The 5G and 3D tools run 24/7.",
    'The 5" screen ships now.',
    "Write to 5 Main St. today.",
    "It ran 3 hours 45 minutes.",
    "The 21-year-old founder is 21 years old.",
    "It ranked No. 5 overall.",
    "1. Open the box",
  ])("%s", (text) => expect(findings(text)).toEqual([]))
})

describe("a figure at the start of a sentence", () => {
  it("is for a person to decide, with nothing to put in", () => {
    expect(findings("12 offices opened.")).toMatchObject([{ ruleId: "sentence-start-number", level: "review", suggestion: null, quote: "12" }])
    expect(findings("We grew. 1,200 people came.")).toMatchObject([{ quote: "1,200" }])
  })
  it("is left alone in an address line or a bullet that is no sentence", () => {
    expect(findings("123 Main St., Austin, Texas 78701")).toEqual([])
    expect(findings("12 new offices")).toEqual([])
  })
})

describe("headlines", () => {
  it("leaves names with a number word to a person, and ages with their capitals", () => {
    expect(findings("Acme Signs Twenty One Pilots", "headline")).toEqual([])
    expect(findings("Eleven Madison Park Opens in May", "headline")).toEqual([])
    expect(findings("Acme Opens Twelve Offices", "headline")).toMatchObject([{ level: "review", suggestion: "12" }])
    expect(findings("Acme opens twelve offices", "headline")).toMatchObject([{ level: "fix", suggestion: "12" }])
    expect(findings("Acme Turns 10 Years Old", "headline")).toEqual([])
    expect(findings("Acme Hires 21 Year Old Chef", "headline")).toMatchObject([{ suggestion: "21-Year-Old" }])
  })
  it("may use figures, even at the start", () => {
    expect(findings("Acme Opens 3 Offices", "headline")).toEqual([])
    expect(findings("3 Offices Open", "headline")).toEqual([])
    expect(findings("Twelve Offices Open", "headline")).toEqual([])
  })
  it("still follow the other number rules", () => {
    expect(fixed("Acme Opens Twelve Offices", "figures-from-10", "headline")).toBe("Acme Opens 12 Offices")
    expect(fixed("Acme Sales Rise 5 Percent", "percent-sign", "headline")).toBe("Acme Sales Rise 5%")
  })
})
