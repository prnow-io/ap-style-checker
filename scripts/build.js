// Compiles src to dist, and puts the demo page with its own copy of the rules in site.
import { execFileSync } from "node:child_process"
import { chmodSync, cpSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { createRequire } from "node:module"
import path from "node:path"
import { pathToFileURL } from "node:url"

const typescript = path.dirname(createRequire(import.meta.url).resolve("typescript/package.json"))
const NOT_FOR_BROWSERS = /(?:\.d\.ts|[/\\](?:cli|command)\.js)$/

rmSync("dist", { recursive: true, force: true })
rmSync("site", { recursive: true, force: true })
execFileSync(process.execPath, [path.join(typescript, "bin", "tsc"), "-p", "tsconfig.json"], { stdio: "inherit" })
chmodSync("dist/cli.js", 0o755)

const { AP_RULES, AP_SOURCES } = await import(pathToFileURL(path.resolve("dist/index.js")).href)
const escape = (text) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;")

function groupHtml(group) {
  const rules = AP_RULES.filter((rule) => rule.group === group)
  const sources = [...new Set(rules.flatMap((rule) => rule.sources))].map((id) => `<a href="${escape(AP_SOURCES[id].url)}">${escape(AP_SOURCES[id].name)}</a>`)
  const list = rules.map((rule) => `<div><dt>${escape(rule.title)}</dt><dd>${escape(rule.why)}</dd></div>`)
  return `<div class="group"><h3>${group}</h3><dl>${list.join("")}</dl><p class="sources">Read more: ${sources.join(", ")}.</p></div>`
}

/** Written into the page, so that it can be read without running anything. */
const rulesHtml = [...new Set(AP_RULES.map((rule) => rule.group))].map(groupHtml).join("\n      ")

cpSync("demo", "site", { recursive: true })
cpSync("dist", "site/lib", { recursive: true, filter: (file) => !NOT_FOR_BROWSERS.test(file) })
const page = readFileSync("demo/index.html", "utf8")
writeFileSync("site/index.html", page.replace("<!-- rule-count -->", String(AP_RULES.length)).replace("<!-- rules -->", () => rulesHtml))
