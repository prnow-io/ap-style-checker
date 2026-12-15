import { checkApStyle, checkText } from "../src/index.js"

// The rules run while a person types. A pattern that looks back over the whole text for each hit takes seconds on these;
// a good one takes a few milliseconds.
const LONGEST = 12_000
const MAX_MS = 400

describe("a text made to be slow", () => {
  it.each([
    "-", "--", "—", " – ", "a", "_", "A.", "A. ", "a.", "a-", "A ", "Aa ", "Aa, ", "Aa, Bb, and ", "Chief ", "Chief, ", "AB ", "(AB) ", "[", "[a", '"', "“", "”", "'",
    "(", " ", " ", "\n", "!", "a!", "…", "...", "a...", ",", ", ", "a,", "a\",", "1", "1 ", "1 to ", "1, ", "1,000,", "$1,000,", "$1,000,000 ", "5 percent ", "one ", "twenty-", "and ",
    "Jan. ", "Jan. 1 ", "Jan. 1, 2026 ", "Dec 5th ", "9 a.m. ", "12 noon ", "St. ", "Austin, TX ", "Austin, TX, ", "N.Y. and ", "SAN JOSE, CA / ", "12 Main Street ", "www.", "a@", "@a", "a.com/", "health care ", "Mr. A ",
  ])("%j, over and over", (piece) => {
    const text = piece.repeat(Math.ceil(LONGEST / piece.length)).slice(0, LONGEST)
    const started = performance.now()
    checkApStyle({ headline: "", summary: "", blocks: [text] })
    checkApStyle({ headline: "", summary: "", blocks: ["A first line.", `${text}.`] })
    expect(performance.now() - started).toBeLessThan(MAX_MS)
  })
})

it("reads a text of 10,000 lines with a mistake in each", () => {
  const text = "It sold 3 saws.\n\n".repeat(10_000)
  const started = performance.now()
  expect(checkText(text)).toHaveLength(10_000)
  expect(performance.now() - started).toBeLessThan(1_500)
})
