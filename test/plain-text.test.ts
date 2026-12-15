import { checkText, fixText, scoreText } from "../src/index.js"
import { readRelease } from "../src/plain-text.js"

const parts = (text: string) => {
  const { doc } = readRelease(text)
  return [doc.headline, ...doc.blocks]
}

describe("readRelease", () => {
  it("takes the first paragraph as the headline when it does not end like a sentence", () => {
    expect(parts("Acme Opens 3 Offices\n\nAUSTIN, Texas — Acme grew.\n\nIt hired 40 people.")).toEqual([
      "Acme Opens 3 Offices", "AUSTIN, Texas — Acme grew.", "It hired 40 people.",
    ])
  })

  it("takes one line as a paragraph when there are no empty lines", () => {
    expect(parts("Acme Opens 3 Offices\nAUSTIN, Texas — Acme grew.\nIt hired 40 people.")).toEqual([
      "Acme Opens 3 Offices", "AUSTIN, Texas — Acme grew.", "It hired 40 people.",
    ])
  })

  it.each([
    ["one sentence", "Acme opened 3 offices.", ["", "Acme opened 3 offices."]],
    ["one line with no period", "Acme opened 3 offices", ["", "Acme opened 3 offices"]],
    ["two paragraphs", "Acme opened.\n\nIt grew.", ["", "Acme opened.", "It grew."]],
    ["nothing", " \n\n ", [""]],
  ])("finds no headline in %s", (_, text, out) => expect(parts(text)).toEqual(out))

  it("knows a company name at the end of a headline from a sentence", () => {
    expect(parts("Roe Buys Acme Inc.\n\nThe deal closed.")).toEqual(["Roe Buys Acme Inc.", "The deal closed."])
  })

  it.each(["FOR IMMEDIATE RELEASE", "For immediate release:", "PRESS RELEASE", "News Release"])("looks below %j for the headline", (marker) => {
    expect(parts(`${marker}\n\nAcme Opens 3 Offices\n\nAcme grew.`)).toEqual(["Acme Opens 3 Offices", marker, "Acme grew."])
  })

  it("joins the lines of a text that is wrapped at a fixed width", () => {
    const text = "Acme, a maker of tools for builders, today said that it opened\n3 offices in Austin and that it will hire 40 people before the\nend of the year."
    expect(parts(text)).toEqual(["", text.replace(/\n/g, " ")])
  })

  it("keeps list items and short lines apart", () => {
    const list = "The new tools that Acme will sell in stores from January on:\n- 3 hammers that are made of steel and last a hundred years long\n- 2 saws"
    expect(parts(`Acme grew.\n\n${list}`)).toEqual(["", "Acme grew.", ...list.split("\n")])
    expect(parts("Acme grew.\n\nJane Doe\nAcme Inc.\n5 Main St.")).toEqual(["", "Acme grew.", "Jane Doe", "Acme Inc.", "5 Main St."])
  })

  it("holds the place of each part in the text, with Windows line ends too", () => {
    const text = "Acme Opens\r\n\r\n  Acme grew.\r\nIt hired."
    const { doc, headlineStart, blockStarts } = readRelease(text)
    expect(text.slice(headlineStart, headlineStart + doc.headline.length)).toBe("Acme Opens")
    expect(doc.blocks.map((block, i) => text.slice(blockStarts[i], blockStarts[i] + block.length))).toEqual(["Acme grew.", "It hired."])
  })
})

describe("checkText", () => {
  it("says where each finding is, what is wrong and why", () => {
    const text = "Acme Opens\n\nAcme grew.\nIt sold 3 saws."
    expect(checkText(text)).toEqual([
      {
        ruleId: "spell-out-small", level: "fix", title: "Spell out one to nine", why: expect.stringContaining("below 10"),
        quote: "3", suggestion: "three", start: 31, end: 32, line: 4, column: 9,
      },
    ])
  })

  it("keeps the reading order when the headline is not the first line", () => {
    const list = checkText("FOR IMMEDIATE RELEASE\n\nAcme Sales Rise 5 Percent\n\nIt sold 3 saws.")
    expect(list.map((f) => f.line)).toEqual([3, 5])
  })

  it("does not read a wrapped line as the start of a sentence", () => {
    const text = "Acme, a maker of tools for builders, today said that it opened\n3 offices in Austin and that it will hire 40 people before the\nend of the year."
    expect(checkText(text)).toMatchObject([{ suggestion: "three", line: 2, column: 1 }])
  })

  it.each(["", " \n ", "\n"])("finds nothing in %j", (text) => expect(checkText(text)).toEqual([]))
})

describe("fixText", () => {
  it("puts in every sure correction and leaves the rest of the text as it was", () => {
    const text = "Acme, Inc. Opens 3 Offices\r\n\r\nAUSTIN, TX, December 15th, 2026 - Acme, Inc. opened 3 offices.\r\n\r\n  Then Mr. Roe spoke!\r\n"
    expect(fixText(text)).toEqual({
      text: "Acme Inc. Opens 3 Offices\r\n\r\nAUSTIN, Texas, Dec. 15, 2026 — Acme Inc. opened three offices.\r\n\r\n  Then Mr. Roe spoke!\r\n",
      fixed: 4,
    })
  })

  it("changes nothing in a text with no mistakes", () => {
    expect(fixText("Acme grew.")).toEqual({ text: "Acme grew.", fixed: 0 })
  })

  it("leaves nothing to fix behind", () => {
    const { text } = fixText("Acme Opens\n\nAcme, Inc. sold 3 saws to Jane Doe, Chief Executive Officer, for 5 million dollars on Dec 5th 2026 at 9:00 AM. It is “done”, she said.")
    expect(checkText(text).filter((f) => f.level === "fix" && f.suggestion !== null)).toEqual([])
  })
})

it("scores a text, with findings that are already known or without", () => {
  const text = "Acme Opens\n\nIt sold 3 saws. Then Mr. Roe spoke."
  expect(scoreText(text)).toEqual({ score: 95, grade: "A" })
  expect(scoreText(text, checkText(text).slice(0, 1))).toEqual({ score: 96, grade: "A" })
  expect(scoreText("")).toEqual({ score: 100, grade: "A" })
})
