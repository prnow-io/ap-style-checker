import fs from "node:fs/promises"
import { parseArgs } from "node:util"
import { looksEnglish } from "./language.js"
import { checkText, fixText, scoreText, type ApTextFinding } from "./plain-text.js"

export interface CommandIo {
  /** What is piped in. Null when nothing is. */
  readPiped: () => Promise<Uint8Array | null>
  out: (text: string) => void
  err: (text: string) => void
}

const HELP = `Find and fix AP style mistakes in a press release or a news text.

Usage:
  ap-style-checker release.txt        show the mistakes
  ap-style-checker --fix release.txt  correct the file
  cat release.txt | ap-style-checker  check piped text

Options:
  --fix      put every sure correction in; with piped text, print the corrected text
  --json     print the findings as JSON
  --version  print the version
  --help     print this help

Ends with 0 when there is nothing to fix, 1 when there are mistakes to fix, and 2 when something went wrong.
`

const OK = 0
const HAS_MISTAKES = 1
const FAILED = 2

const PIPED = "Piped text"

/** Something the person can put right. Its message is shown as it is. */
class UsageError extends Error {}

/** Anything else would come back damaged when it is written again. */
function decode(content: Uint8Array): string {
  try {
    const text = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(content)
    if (!text.includes("\0")) return text
  } catch {
    // Not UTF-8: the same message as for a file that is not text at all.
  }
  throw new UsageError("this is not plain text in UTF-8. Save it as a UTF-8 .txt file first.")
}

const REASONS: Record<string, string> = {
  ENOENT: "there is no such file.",
  EISDIR: "this is a folder, not a file.",
  EACCES: "no permission to open this file.",
  EPERM: "no permission to open this file.",
}

function reasonFor(error: unknown): string {
  if (error instanceof UsageError) return error.message
  const { code = "", message = String(error) } = error as NodeJS.ErrnoException
  return REASONS[code] ?? message
}

function report(text: string, findings: readonly ApTextFinding[]): string {
  if (findings.length === 0) return "  No AP style mistakes found.\n"
  const places = findings.map((f) => `${f.line}:${f.column}`)
  const width = Math.max(...places.map((place) => place.length))
  const rows = findings.flatMap((f, i) => {
    const quote = f.quote.replace(/\s+/g, " ")
    const start = `  ${places[i].padEnd(width)}  ${f.level.padEnd(6)}  `
    return [`${start}${f.title}`, `${" ".repeat(start.length)}${f.suggestion === null ? quote : `${quote} => ${f.suggestion}`}`]
  })
  const toFix = findings.filter((f) => f.level === "fix").length
  const { score, grade } = scoreText(text, findings)
  return `${rows.join("\n")}\n\n${toFix} to fix, ${findings.length - toFix} to review. Score ${score} (${grade}).\n`
}

const corrections = (n: number): string => `${n} ${n === 1 ? "correction" : "corrections"} made.`

async function version(): Promise<string> {
  const { version } = JSON.parse(await fs.readFile(new URL("../package.json", import.meta.url), "utf8")) as { version: string }
  return version
}

interface Options {
  fix: boolean
  json: boolean
}

interface Checked {
  file: string | null
  text: string
  findings: ApTextFinding[]
  fixed: number
}

async function checkOne(file: string | null, content: Uint8Array, options: Options): Promise<Checked> {
  const original = decode(content)
  const { text, fixed } = options.fix ? fixText(original) : { text: original, fixed: 0 }
  if (file !== null && fixed > 0) await fs.writeFile(file, text)
  return { file, text, findings: checkText(text), fixed }
}

function show(checked: readonly Checked[], options: Options, io: CommandIo): void {
  if (options.json) {
    const list = checked.map(({ file, text, findings }) => ({ file, ...scoreText(text, findings), findings }))
    io.out(`${JSON.stringify(list, null, 2)}\n`)
  } else if (options.fix && checked[0]?.file === null) {
    io.out(checked[0].text)
  } else {
    const parts = checked.map(({ file, text, findings, fixed }) => `${file ?? PIPED}\n${fixed > 0 ? `  ${corrections(fixed)}\n` : ""}${report(text, findings)}`)
    io.out(parts.join("\n"))
  }
}

async function checkAll(files: readonly string[], options: Options, io: CommandIo): Promise<number> {
  const sources: (string | null)[] = files.length > 0 ? [...files] : [null]
  const checked: Checked[] = []
  let failed = false
  for (const file of sources) {
    try {
      const content = file === null ? await io.readPiped() : await fs.readFile(file)
      if (content === null) {
        io.err(HELP)
        return FAILED
      }
      const result = await checkOne(file, content, options)
      if (!looksEnglish(result.text)) io.err(`${file ?? PIPED} does not look like English. The rules are only for English.\n`)
      checked.push(result)
    } catch (error) {
      failed = true
      io.err(`${file ?? PIPED}: ${reasonFor(error)}\n`)
    }
  }
  if (checked.length > 0) show(checked, options, io)
  if (failed) return FAILED
  const isPrinted = options.fix && files.length === 0
  return !isPrinted && checked.some(({ findings }) => findings.some((f) => f.level === "fix")) ? HAS_MISTAKES : OK
}

/** Runs the command and returns the code it ends with. */
export async function runCommand(args: string[], io: CommandIo): Promise<number> {
  try {
    const { values, positionals } = parseArgs({
      args,
      allowPositionals: true,
      options: { fix: { type: "boolean" }, json: { type: "boolean" }, help: { type: "boolean", short: "h" }, version: { type: "boolean", short: "v" } },
    })
    if (values.help) io.out(HELP)
    else if (values.version) io.out(`${await version()}\n`)
    else if (values.fix && values.json) throw new UsageError("Use --fix or --json, not both.")
    else return await checkAll(positionals, { fix: values.fix ?? false, json: values.json ?? false }, io)
    return OK
  } catch (error) {
    io.err(`${error instanceof Error ? error.message : String(error)}\nRun ap-style-checker --help to see how it works.\n`)
    return FAILED
  }
}
