import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { runCommand } from "../src/command.js"

let dir: string
beforeEach(() => void (dir = fs.mkdtempSync(path.join(os.tmpdir(), "ap-style-"))))
afterEach(() => fs.rmSync(dir, { recursive: true, force: true }))

const file = (name: string, content: string | Buffer): string => {
  const target = path.join(dir, name)
  fs.writeFileSync(target, content)
  return target
}

async function run(args: string[], piped: string | null = null) {
  let out = ""
  let err = ""
  const code = await runCommand(args, {
    readPiped: async () => (piped === null ? null : Buffer.from(piped)),
    out: (text) => void (out += text),
    err: (text) => void (err += text),
  })
  return { code, out, err }
}

const RELEASE = "Acme, Inc. Opens Plant\n\nAcme sold 3 saws. Then Mr. Roe spoke.\n"

describe("checking", () => {
  it("shows each finding with its place, what to write and the score, and ends with 1", async () => {
    const target = file("a.txt", RELEASE)
    const { code, out, err } = await run([target])
    expect(code).toBe(1)
    expect(err).toBe("")
    expect(out).toBe(
      [
        target,
        "  1:1   fix     No comma before Inc. in a name",
        "                Acme, Inc. => Acme Inc.",
        "  3:11  fix     Spell out one to nine",
        "                3 => three",
        "  3:24  review  Courtesy titles",
        "                Mr. Roe => Roe",
        "",
        "2 to fix, 1 to review. Score 91 (A).",
        "",
      ].join("\n"),
    )
  })

  it("ends with 0 when only a person can decide what is left", async () => {
    const { code, out } = await run([file("a.txt", "Then Mr. Roe spoke.\n")])
    expect(code).toBe(0)
    expect(out).toContain("0 to fix, 1 to review.")
  })

  it("says so when there is nothing to change", async () => {
    const target = file("a.txt", "Acme grew.\n")
    expect(await run([target])).toEqual({ code: 0, out: `${target}\n  No AP style mistakes found.\n`, err: "" })
  })

  it("reads piped text", async () => {
    const { code, out } = await run([], RELEASE)
    expect(code).toBe(1)
    expect(out).toMatch(/^Piped text\n/)
  })

  it("checks several files and ends with 1 when one of them has a mistake", async () => {
    const { code, out } = await run([file("a.txt", "Acme grew.\n"), file("b.txt", RELEASE)])
    expect(code).toBe(1)
    expect(out).toMatch(/a\.txt\n[^]*\n\n[^\n]*b\.txt\n/)
  })

  it("gives JSON for other programs", async () => {
    const target = file("a.txt", RELEASE)
    const { code, out } = await run(["--json", target])
    expect(code).toBe(1)
    expect(JSON.parse(out)).toMatchObject([{ file: target, score: 91, grade: "A", findings: [{ ruleId: "company-suffix-comma", line: 1 }, {}, {}] }])
    expect(JSON.parse((await run(["--json"], RELEASE)).out)).toMatchObject([{ file: null }])
  })

  it("warns when the text is not English", async () => {
    const { err } = await run([], "Acme, un fabricante de herramientas, abrió el martes una nueva planta en Austin y contratará a 40 personas antes de fin de año para fabricar sierras, martillos y otras herramientas.")
    expect(err).toBe("Piped text does not look like English. The rules are only for English.\n")
  })
})

describe("--fix", () => {
  it("writes the corrections into the file and shows what is left", async () => {
    const target = file("a.txt", RELEASE)
    const { code, out } = await run(["--fix", target])
    expect(fs.readFileSync(target, "utf8")).toBe("Acme Inc. Opens Plant\n\nAcme sold three saws. Then Mr. Roe spoke.\n")
    expect(code).toBe(0)
    expect(out).toContain("2 corrections made.")
    expect(out).toContain("0 to fix, 1 to review.")
  })

  it("prints piped text, and nothing else, so it can go into a file", async () => {
    expect(await run(["--fix"], RELEASE)).toEqual({ code: 0, out: "Acme Inc. Opens Plant\n\nAcme sold three saws. Then Mr. Roe spoke.\n", err: "" })
  })

  it("does not write a file that needs no change", async () => {
    const target = file("a.txt", "Acme grew.\n")
    fs.chmodSync(target, 0o444)
    expect((await run(["--fix", target])).code).toBe(0)
  })

  it("keeps the mark that some Windows programs put at the start of a file", async () => {
    const target = file("a.txt", "﻿Acme sold 3 saws.\r\n")
    await run(["--fix", target])
    expect(fs.readFileSync(target, "utf8")).toBe("﻿Acme sold three saws.\r\n")
  })
})

describe("what goes wrong", () => {
  it("names a file it can't read, checks the others and ends with 2", async () => {
    const missing = path.join(dir, "no.txt")
    const { code, out, err } = await run([missing, file("a.txt", RELEASE)])
    expect(code).toBe(2)
    expect(err).toBe(`${missing}: there is no such file.\n`)
    expect(out).toContain("2 to fix")
    expect((await run([dir])).err).toBe(`${dir}: this is a folder, not a file.\n`)
  })

  it.each([
    ["a Word file", Buffer.from([0x50, 0x4b, 0x03, 0x04, 0, 0, 0, 0])],
    ["a text in another encoding", Buffer.from([0x43, 0x61, 0x66, 0xe9, 0x20, 0x33])],
  ])("never touches %s", async (_, content) => {
    const target = file("a.txt", content)
    const { code, err } = await run(["--fix", target])
    expect(code).toBe(2)
    expect(err).toBe(`${target}: this is not plain text in UTF-8. Save it as a UTF-8 .txt file first.\n`)
    expect(fs.readFileSync(target)).toEqual(content)
  })

  it("explains an option it does not know, and two that don't go together", async () => {
    expect(await run(["--fixx"])).toMatchObject({ code: 2, out: "", err: expect.stringContaining("--fixx") })
    expect(await run(["--fix", "--json"], RELEASE)).toMatchObject({ code: 2, err: expect.stringContaining("Use --fix or --json, not both.") })
  })

  it("shows how to use it when there is nothing to check", async () => {
    expect(await run([])).toMatchObject({ code: 2, out: "", err: expect.stringContaining("Usage:") })
  })
})

it("shows its help and its version", async () => {
  expect(await run(["--help"])).toMatchObject({ code: 0, out: expect.stringContaining("Usage:"), err: "" })
  const { version } = JSON.parse(fs.readFileSync("package.json", "utf8"))
  expect(await run(["--version"])).toEqual({ code: 0, out: `${version}\n`, err: "" })
})
