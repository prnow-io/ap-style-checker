import { findings, fixedAll } from "./helpers.js"

describe("dates and times that need changing", () => {
  it.each([
    ["It opens December 15 in Austin.", "It opens Dec. 15 in Austin."],
    ["It opens Dec. 15th in Austin.", "It opens Dec. 15 in Austin."],
    ["It opens Sep. 5 in Austin.", "It opens Sept. 5 in Austin."],
    ["It opens Mar. 5 in Austin.", "It opens March 5 in Austin."],
    ["It opens Dec 15 2026.", "It opens Dec. 15, 2026."],
    ["It opened in Dec. 2026.", "It opened in December 2026."],
    ["It opens on December 15th, 2026 in Austin.", "It opens on Dec. 15, 2026, in Austin."],
    ["Doors open at 9:00 AM.", "Doors open at 9 a.m."],
    ["Doors open at 9 AM. Bring a coat.", "Doors open at 9 a.m. Bring a coat."],
    ["It runs 9:30pm to 11 PM daily.", "It runs 9:30 p.m. to 11 p.m. daily."],
    ["It runs 10am-4pm daily.", "It runs 10 a.m.-4 p.m. daily."],
    ["Lunch is at 12 noon daily.", "Lunch is at noon daily."],
    ["It ends at 12:00 AM daily.", "It ends at midnight daily."],
    ["It starts at 12:00 PM.", "It starts at noon."],
    ["It starts at 12 p.m. EST.", "It starts at noon EST."],
    ["It opens Mon., Dec. 15.", "It opens Monday, Dec. 15."],
    ["It runs Tues. through Thurs. at noon.", "It runs Tuesday through Thursday at noon."],
    ["It began in the 1990's.", "It began in the 1990s."],
  ])("%s", (text, out) => expect(fixedAll(text)).toBe(out))

  it("reports one finding for a date with three mistakes", () => {
    const list = findings("It opens on December 15th, 2026 in Austin.")
    expect(list).toHaveLength(1)
    expect(list[0].ruleId).toBe("month-form")
    expect(list[0].also).toEqual(["ordinal-date", "comma-after-year"])
  })
})

describe("dates and times that are right as they are", () => {
  it.each([
    "It opens Dec. 15, 2026, in Austin.",
    "It opens March 5 at 9 a.m.",
    "It opens at 9 a.m. Monday.",
    "It opened in December 2026.",
    "We sat. Then the Sun. rose.",
    "It may 5x output.",
    "The 1990s were kind.",
    "It beat 2020's best year.",
    "It ends Dec. 15, 2026.",
    "It ran Dec. 15-17 at 12:30 p.m. daily.",
    "The plan (Dec. 15, 2026) stands.",
  ])("%s", (text) => expect(findings(text)).toEqual([]))

  it("needs no comma after the year in a headline", () => {
    expect(findings("Acme Opens Dec. 15, 2026 in Austin", "headline")).toEqual([])
    expect(fixedAll("Acme Opens December 15", "headline")).toBe("Acme Opens Dec. 15")
  })
})
