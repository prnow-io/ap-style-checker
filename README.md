# ap-style-checker

Find and fix AP style mistakes in press releases and news copy. It has 26 rules, no dependencies and no AI, and it works offline.

**[Try it in your browser](https://prnow-io.github.io/ap-style-checker/)**

```
$ npx ap-style-checker release.txt
release.txt
  1:6   fix     No comma before Inc. in a name
                Tools, Inc. => Tools Inc.
  3:1   fix     Dateline
                Austin, TX, December 15th, 2026 - => AUSTIN, Texas, Dec. 15, 2026 —
  3:53  fix     Spell out one to nine
                3 => three

3 to fix, 0 to review. Score 88 (A).
```

## Command line

```sh
npx ap-style-checker release.txt         # show the mistakes
npx ap-style-checker --fix release.txt   # correct the file
cat release.txt | npx ap-style-checker   # check piped text
npx ap-style-checker --json release.txt  # findings as JSON
```

It reads plain text in UTF-8. It ends with 0 when there is nothing to fix, 1 when there are mistakes to fix and 2 when something went wrong, so you can use it in a build.

## In your code

```sh
npm install ap-style-checker
```

```js
import { checkText, fixText, scoreText } from "ap-style-checker"

const text = "Acme Opens\n\nAcme, Inc. sold 3 saws."

checkText(text)[1]
// {
//   ruleId: "spell-out-small",
//   level: "fix",
//   title: "Spell out one to nine",
//   why: "Numbers below 10 are written as words, except in ages, money, …",
//   quote: "3",
//   suggestion: "three",
//   start: 28, end: 29, line: 3, column: 17
// }

fixText(text)   // { text: "Acme Opens\n\nAcme Inc. sold three saws.", fixed: 2 }
scoreText(text) // { score: 92, grade: "A" }
```

- `level` is `"fix"` when something is clearly wrong and `"review"` when a person has to decide. `fixText` only touches the first kind.
- `suggestion` is `null` when nothing certain can be put in.
- `checkText` takes the first line as the headline when it looks like one. Do you already have the headline and the paragraphs apart? Use `checkApStyle({ headline, summary, blocks })`.
- `AP_RULES` holds every rule with its explanation and its sources.
- `looksEnglish(text)` tells you whether the rules make sense for a text.

## What it does not do

- **It misses mistakes.** When a rule is not sure, it says nothing, because a wrong correction is worse than a missed one.
- **It leaves quotes alone.** Words inside direct quotes belong to the speaker. Only the marks around them are checked.
- **It knows only English** and U.S. news style.
- **It does not replace the AP Stylebook.** The rules follow public guides such as [Purdue OWL](https://owl.purdue.edu/owl/subject_specific_writing/journalism_and_journalistic_writing/ap_style.html) and [Poynter](https://www.poynter.org/reporting-editing/2026/common-ap-style-mistakes-ren-laforme-rants/), and AP changes its style from time to time.

Before the first version we ran it on 61 published press releases and read every correction marked `fix`. We found no wrong one left. If you find one, please [open an issue](https://github.com/prnow-io/ap-style-checker/issues) with the sentence.

## Rules

**Numbers**

| Rule | What it is about | Level |
|---|---|---|
| `percent-sign` | Use % with a figure | fix |
| `money` | Dollar amounts | fix |
| `ages` | Ages as adjectives | fix |
| `spell-out-small` | Spell out one to nine | fix |
| `figures-from-10` | Use figures from 10 up | fix |
| `sentence-start-number` | Don't open a sentence with a figure | review |

**Dates and times**

| Rule | What it is about | Level |
|---|---|---|
| `month-form` | Short or full month | fix |
| `ordinal-date` | No st, nd, rd or th in dates | fix |
| `comma-after-year` | Comma after the year | fix |
| `time-form` | Times of day | fix |
| `weekday-name` | Weekdays in full | fix |
| `decade-form` | Decades | fix |

**Places**

| Rule | What it is about | Level |
|---|---|---|
| `dateline` | Dateline | fix |
| `state-name` | State names in full | fix |
| `street-address` | Street addresses | fix |

**Names and titles**

| Rule | What it is about | Level |
|---|---|---|
| `title-case-after-name` | Job title after a name | fix |
| `courtesy-title` | Courtesy titles | review |
| `bracketed-short-form` | Short form in brackets | review |
| `company-suffix-comma` | No comma before Inc. in a name | fix |

**Punctuation**

| Rule | What it is about | Level |
|---|---|---|
| `quote-punctuation` | Commas and periods in quotes | fix |
| `dash-spacing` | Space around dashes | fix |
| `ellipsis-spacing` | Space around an ellipsis | fix |
| `serial-comma` | Comma before the last item | review |
| `brackets-in-quote` | Square brackets in a quote | review |
| `exclamation-mark` | Exclamation marks | review |

**Words**

| Rule | What it is about | Level |
|---|---|---|
| `word-spelling` | Spelling AP prefers | fix |

## Who makes this

[PRNow](https://prnow.io), where you can write a press release and send it to news sites. New to AP style? Start with our [short explanation](https://prnow.io/terms/ap-style). For more than 50 rules, with AI for the ones that need judgment, use the [AP style checker on PRNow](https://prnow.io/tools/ap-style-checker).

Contributions are welcome: see [CONTRIBUTING.md](CONTRIBUTING.md). MIT license.

This project is not affiliated with The Associated Press.
