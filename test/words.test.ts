import { findings, fixed } from "./helpers.js"

describe("word-spelling", () => {
  it.each([
    ["The health care sector grew.", "The healthcare sector grew."],
    ["The health-care sector grew.", "The healthcare sector grew."],
    ["Health care costs rose.", "Healthcare costs rose."],
    ["Send an e-mail today.", "Send an email today."],
    ["E-mails went out.", "Emails went out."],
    ["Our web site is live.", "Our website is live."],
    ["Our Web site is live.", "Our website is live."],
    ["They use the Internet daily.", "They use the internet daily."],
    ["It is alright now.", "It is all right now."],
  ])("%s", (text, out) => expect(fixed(text, "word-spelling")).toBe(out))

  it.each([
    "Kaiser Health Care Center opened.",
    "The Internet Archive grew.",
    "The Internet of Things grew.",
    "Our healthcare website and email work.",
    "Internet use grew.",
  ])("leaves alone: %s", (text) => expect(findings(text)).toEqual([]))

  it("leaves title case alone in a headline", () => {
    expect(findings("Acme Opens Health Care Center for Internet Users", "headline")).toEqual([])
    expect(fixed("Acme Opens New Web Site", "word-spelling", "headline")).toBe("Acme Opens New Website")
  })
})
