import { applyAll, findings, fixedAll, leadFindings } from "./helpers.js"
import { checkApStyle } from "../src/index.js"
import { DATELINE_CITIES, US_STATES } from "../src/data.js"

const lead = (text: string) => applyAll(text, leadFindings(text))

describe("the lists", () => {
  it("has 50 states, D.C. and the 30 cities that stand alone", () => {
    expect(US_STATES).toHaveLength(51)
    expect(US_STATES.filter((s) => s.ap === s.name).map((s) => s.name)).toEqual(
      ["Alaska", "Hawaii", "Idaho", "Iowa", "Maine", "Ohio", "Texas", "Utah"],
    )
    expect(DATELINE_CITIES.size).toBe(30)
  })
})

describe("states and addresses in the text", () => {
  it.each([
    ["Acme is in Austin, TX and grew.", "Acme is in Austin, Texas and grew."],
    ["Acme left San Jose, Calif., in May.", "Acme left San Jose, California, in May."],
    ["Acme left San Jose, Calif.", "Acme left San Jose, California."],
    ["The Austin, TX-based company grew.", "The Austin, Texas-based company grew."],
    ["The San Jose, CA-based company grew.", "The San Jose, California-based company grew."],
    ["Acme (San Jose, CA) grew.", "Acme (San Jose, California) grew."],
    ["A San Francisco, CA company grew.", "A San Francisco, California company grew."],
    ["It is in Portland, OR and in Vancouver, WA today.", "It is in Portland, Oregon and in Vancouver, Washington today."],
    ["Acme is in Baltimore, MD, today.", "Acme is in Baltimore, Maryland, today."],
    ["Visit 101 North Grant Street today.", "Visit 101 N. Grant St. today."],
    ["Visit 12 Ocean Avenue.", "Visit 12 Ocean Ave."],
    ["Visit 12 South Ocean Drive.", "Visit 12 S. Ocean Drive."],
  ])("%s", (text, out) => expect(fixedAll(text)).toBe(out))

  it.each([
    "Write to 5 Main St., Austin, TX 78701.",
    "Grant Street is closed.",
    "The 7 Wall Street analysts agreed.",
    "In 2026 Main Street reopened.",
    "Dr. Jane Doe, MD, joined.",
    // Letters that are a state only sometimes.
    "She leads Culture, DE&I and People.",
    "It serves HR, IT, OR and labs.",
    "They said Yes, OK and left.",
    "It opens in Toronto, CA and in Berlin, DE this year.",
    "It is open in Mumbai, IN and in Bogota, CO today.",
    "Join us on Monday, IN the park.",
    "ACME OPENS IN AUSTIN, TX TODAY.",
    "The office is in Washington, D.C., and Austin, Texas.",
  ])("leaves alone: %s", (text) => expect(findings(text)).toEqual([]))

  it("only asks for a look in a headline", () => {
    expect(findings("Acme Opens in Austin, TX", "headline")).toMatchObject([{ ruleId: "state-name", level: "review", suggestion: "Texas" }])
  })
})

describe("dateline", () => {
  it.each([
    ["SAN JOSE, CA — Acme opened.", "SAN JOSE, Calif. — Acme opened."],
    ["SAN JOSE, California — Acme opened.", "SAN JOSE, Calif. — Acme opened."],
    ["Austin, TX, December 15th, 2026 - Acme opened.", "AUSTIN, Texas, Dec. 15, 2026 — Acme opened."],
    ["Austin, TX (December 15, 2026) – Acme opened.", "AUSTIN, Texas (Dec. 15, 2026) — Acme opened."],
    ["WASHINGTON, D.C. — Acme opened.", "WASHINGTON — Acme opened."],
    ["DENVER, Colo.— Acme opened.", "DENVER — Acme opened."],
    ["New York, NY, Dec. 15, 2026 /SomeWire/ -- Acme opened.", "NEW YORK, Dec. 15, 2026 /SomeWire/ — Acme opened."],
    ["London, UK – Acme opened.", "LONDON, UK — Acme opened."],
  ])("%s", (text, out) => {
    expect(lead(text)).toBe(out)
    expect(leadFindings(text).map((f) => f.ruleId)).toEqual(["dateline"])
  })

  it.each([
    "AUSTIN, Texas, Dec. 15, 2026 — Acme opened.",
    "NEW YORK — Acme opened.",
    "WASHINGTON, Pa. — Acme opened.",
    "Acme — a maker of tools — opened.",
    "Self-driving cars arrived.",
    "AUSTIN, Texas, Dec. 15, 2026 —",
    "Acme, the toolmaker, opened - at last.",
  ])("leaves alone: %s", (text) => expect(leadFindings(text).filter((f) => f.ruleId === "dateline")).toEqual([]))

  describe("after a few lines of highlights, as many releases have", () => {
    const check = (...blocks: string[]) => checkApStyle({ headline: "", summary: "", blocks }).map((f) => [f.ruleId, f.block, f.suggestion])
    const highlights = ["Sales grew in every region.", "Acme hired 40 people in the spring."]
    it("finds it, and leaves its short state alone", () => {
      expect(check(...highlights, "WALTHAM, Mass., Dec. 3, 2026 — Acme today opened a plant.")).toEqual([])
      expect(check(...highlights, "Waltham, MA, Dec. 3, 2026 — Acme today opened a plant.")).toEqual([["dateline", 2, "WALTHAM, Mass., Dec. 3, 2026 —"]])
      expect(check(...highlights, "ARMONK, N.Y. and SUNNYVALE, Calif., June 4, 2026 — Acme today opened a plant.")).toEqual([])
    })
    it("finds one without a date when the city stands in capitals and has its state", () => {
      expect(check(...highlights, "WAVERLY, Ill. — Acme marks 34 years in business.")).toEqual([])
    })
    it("otherwise needs a date there, and takes the first one only", () => {
      expect(check(...highlights, "Chicago — Acme opened a plant.")).toEqual([])
      expect(check("AUSTIN, Texas, Dec. 3, 2026 — Acme goes on tour.", "Chicago, Dec. 5 — Main Hall.", "Boston, Dec. 9 — North Hall.")).toEqual([])
    })
  })

  it("leaves the short states of a dateline with two cities, and shortens the postal ones", () => {
    const rest = ", June 4, 2026 — Acme and Bolt today opened a plant."
    expect(leadFindings(`ARMONK, N.Y. and SUNNYVALE, Calif.${rest}`)).toEqual([])
    expect(applyAll(`ARMONK, NY and SUNNYVALE, CA${rest}`, leadFindings(`ARMONK, NY and SUNNYVALE, CA${rest}`))).toBe(`ARMONK, N.Y. and SUNNYVALE, Calif.${rest}`)
    const later = "ARMONK, N.Y. and SUNNYVALE, Calif., June 4, 2026 — Acme of Austin, TX opened."
    expect(leadFindings(later).map((f) => f.suggestion)).toEqual(["Texas"])
  })

  it.each([
    ["SAN JOSE, CA / SOMEWIRE / December 3, 2026 / Acme opened.", "SAN JOSE, Calif. / SOMEWIRE / Dec. 3, 2026 / Acme opened."],
    ["SAN JOSE, CA, UNITED STATES, December 3, 2026 /SomeWire.com/ -- Acme opened.", "SAN JOSE, Calif., UNITED STATES, Dec. 3, 2026 /SomeWire.com/ — Acme opened."],
    ["Austin, TX / Newswire / December 3, 2026 / Acme opened.", "Austin, Texas / Newswire / Dec. 3, 2026 / Acme opened."],
    // A period or a plain hyphen behind the date, or a month alone. All from real releases.
    ["SPRINGFIELD, Va., Dec. 15, 2026. A call to Acme is free.", "SPRINGFIELD, Va., Dec. 15, 2026. A call to Acme is free."],
    ["Tampa, FL, November 2026 - Acme opened.", "Tampa, Fla., November 2026 - Acme opened."],
    ["Eugene, OR, December 15, 2026. Acme opened.", "Eugene, Ore., Dec. 15, 2026. Acme opened."],
    // A city that stands alone in a dateline gets no short state, so it is left as it is.
    ["LAS VEGAS, NV, December 2026. Acme opened.", "LAS VEGAS, NV, December 2026. Acme opened."],
  ])("reads other ways to write one: %s", (text, out) => expect(lead(text)).toBe(out))

  it("is only looked for where the release starts", () => {
    expect(findings("Austin, TX — Acme opened.").map((f) => f.ruleId)).toEqual(["state-name"])
  })
})
