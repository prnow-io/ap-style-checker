import type { ApRule, ApSourceId } from "./types.js"

/** Where each rule can be read in public. The explanations below are ours, not copied. */
export const AP_SOURCES: Record<ApSourceId, { name: string; url: string }> = {
  purdue: {
    name: "Purdue OWL",
    url: "https://owl.purdue.edu/owl/subject_specific_writing/journalism_and_journalistic_writing/ap_style.html",
  },
  "poynter-percent": {
    name: "Poynter, 2019",
    url: "https://www.poynter.org/reporting-editing/2019/ap-says-the-percentage-sign-now-ok-when-used-with-a-numeral-thats-shift5/",
  },
  "poynter-mistakes": {
    name: "Poynter, January 2026",
    url: "https://www.poynter.org/reporting-editing/2026/common-ap-style-mistakes-ren-laforme-rants/",
  },
  aces: {
    name: "ACES, April 2026",
    url: "https://aceseditors.org/2026/04/24/ap-announces-stylebook-changes-healthcare-tops-list/",
  },
  dictionary: { name: "PRNow dictionary: AP style", url: "https://prnow.io/terms/ap-style" },
  kennesaw: {
    name: "Kennesaw State University Writing Center",
    url: "https://campus.kennesaw.edu/current-students/academics/writing-center/resources/docs/style-specific/ap-general-rules.pdf",
  },
  prdaily: { name: "PR Daily", url: "https://www.prdaily.com/how-to-use-minor-punctuation-marks-in-ap-style/" },
  "writing-explained": { name: "Writing Explained", url: "https://writingexplained.org/ap-style/ap-style-incorporated" },
}

/** Every rule, in the order they are shown. When two findings of one length overlap, the earlier rule here stays. */
export const AP_RULES: readonly ApRule[] = [
  // Numbers
  {
    id: "percent-sign", group: "Numbers", level: "fix", sources: ["poynter-percent", "purdue"],
    title: "Use % with a figure",
    why: "Write a percentage as a figure followed by the % sign, with no space between them.",
  },
  {
    id: "money", group: "Numbers", level: "fix", sources: ["purdue"],
    title: "Dollar amounts",
    why: "The dollar sign already says dollars, and round millions read better as a figure plus the word million.",
  },
  {
    id: "ages", group: "Numbers", level: "fix", sources: ["purdue"],
    title: "Ages as adjectives",
    why: "An age takes a figure, and hyphens join it up when it stands before the person it describes.",
  },
  {
    id: "spell-out-small", group: "Numbers", level: "fix", sources: ["purdue", "kennesaw"],
    title: "Spell out one to nine",
    why: "Numbers below 10 are written as words, except in ages, money, percentages, dates, times, measurements and addresses.",
  },
  {
    id: "figures-from-10", group: "Numbers", level: "fix", sources: ["purdue", "kennesaw"],
    title: "Use figures from 10 up",
    why: "Numbers of 10 and more are written as figures, unless they open the sentence.",
  },
  {
    id: "sentence-start-number", group: "Numbers", level: "review", sources: ["purdue", "kennesaw"],
    title: "Don't open a sentence with a figure",
    why: "Spell the number out or turn the sentence around. Only a year may open a sentence as a figure.",
  },
  // Dates and times
  {
    id: "month-form", group: "Dates and times", level: "fix", sources: ["purdue", "kennesaw"],
    title: "Short or full month",
    why: "Shorten the longer months when a day follows, and write the month in full when it stands alone or with a year.",
  },
  {
    id: "ordinal-date", group: "Dates and times", level: "fix", sources: ["purdue"],
    title: "No st, nd, rd or th in dates",
    why: "The day in a date is a plain figure, with no letters after it.",
  },
  {
    id: "comma-after-year", group: "Dates and times", level: "fix", sources: ["purdue"],
    title: "Comma after the year",
    why: "When a full date stands inside a sentence, the year has a comma before it and another after it.",
  },
  {
    id: "time-form", group: "Dates and times", level: "fix", sources: ["purdue"],
    title: "Times of day",
    why: "Use a figure with a.m. or p.m., drop :00, and write noon and midnight as words without a 12.",
  },
  {
    id: "weekday-name", group: "Dates and times", level: "fix", sources: ["purdue", "kennesaw"],
    title: "Weekdays in full",
    why: "Days of the week are not shortened in running text.",
  },
  {
    id: "decade-form", group: "Dates and times", level: "fix", sources: ["purdue"],
    title: "Decades",
    why: "A decade takes a plain s, with no apostrophe before it.",
  },
  // Places
  {
    id: "dateline", group: "Places", level: "fix", sources: ["purdue", "poynter-mistakes"],
    title: "Dateline",
    why: "The city is in capitals, the state takes its AP short form, well-known cities stand alone, and a spaced dash follows.",
  },
  {
    id: "state-name", group: "Places", level: "fix", sources: ["purdue"],
    title: "State names in full",
    why: "In the text, write the state out after a city. Postal letters belong in addresses with a ZIP code.",
  },
  {
    id: "street-address", group: "Places", level: "fix", sources: ["purdue", "kennesaw"],
    title: "Street addresses",
    why: "With a house number, shorten Street, Avenue, Boulevard and the compass direction. Other road names stay whole.",
  },
  // Names and titles
  {
    id: "title-case-after-name", group: "Names and titles", level: "fix", sources: ["purdue"],
    title: "Job title after a name",
    why: "A job title that comes after the name, set off by a comma, is in lowercase.",
  },
  {
    id: "courtesy-title", group: "Names and titles", level: "review", sources: ["purdue", "kennesaw"],
    title: "Courtesy titles",
    why: "Courtesy titles are left out, except inside a quote or when the person asks for one.",
  },
  {
    id: "bracketed-short-form", group: "Names and titles", level: "review", sources: ["poynter-mistakes", "kennesaw"],
    title: "Short form in brackets",
    why: "Don't put the initials in brackets after a name. If readers won't recognize them later on, use the name or a plain word.",
  },
  {
    id: "company-suffix-comma", group: "Names and titles", level: "fix", sources: ["writing-explained", "kennesaw"],
    title: "No comma before Inc. in a name",
    why: "Inc., Ltd., Corp. and Co. follow the company name directly, even when the company itself uses a comma.",
  },
  // Punctuation
  {
    id: "quote-punctuation", group: "Punctuation", level: "fix", sources: ["purdue", "kennesaw"],
    title: "Commas and periods in quotes",
    why: "A comma or period at the end of a quote goes inside the closing quote mark.",
  },
  {
    id: "dash-spacing", group: "Punctuation", level: "fix", sources: ["poynter-mistakes"],
    title: "Space around dashes",
    why: "Use a long dash with a space on each side of it.",
  },
  {
    id: "ellipsis-spacing", group: "Punctuation", level: "fix", sources: ["poynter-mistakes"],
    title: "Space around an ellipsis",
    why: "Three dots are treated like a word, with a space before and after.",
  },
  {
    id: "serial-comma", group: "Punctuation", level: "review", sources: ["purdue", "kennesaw"],
    title: "Comma before the last item",
    why: "A simple list needs no comma before and or or. Keep it when the sentence would be unclear without it.",
  },
  {
    id: "brackets-in-quote", group: "Punctuation", level: "review", sources: ["poynter-mistakes"],
    title: "Square brackets in a quote",
    why: "Avoid adding words to a quote in brackets. Use part of the quote, or put it in your own words.",
  },
  {
    id: "exclamation-mark", group: "Punctuation", level: "review", sources: ["prdaily"],
    title: "Exclamation marks",
    why: "Keep them for real surprise. In a news text a period almost always does the job.",
  },
  // Words
  {
    id: "word-spelling", group: "Words", level: "fix", sources: ["aces", "dictionary"],
    title: "Spelling AP prefers",
    why: "AP writes healthcare, email and website as one word, internet in lowercase, and all right as two words.",
  },
]

const BY_ID: ReadonlyMap<string, ApRule> = new Map(AP_RULES.map((rule) => [rule.id, rule]))

/** The rule behind a finding, or null when there is no rule with this id. */
export function getApRule(id: string): ApRule | null {
  return BY_ID.get(id) ?? null
}
