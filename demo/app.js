import { checkText, fixText, looksEnglish, scoreText } from "./lib/index.js"

const SAMPLE = `Acme Tools, Inc. Opens 3 New Stores in Texas

Austin, TX, December 15th, 2026 - Acme Tools, Inc. today opened 3 stores and hired forty people, a 12 percent rise in staff.

Jane Roe, Chief Executive Officer, said the company web site will take orders from Jan 5.

“We sell tools that last”, Roe said.

The doors open at 9:00 AM on Saturday. Visitors get free coffee, doughnuts, and a hammer.
`

const CHECK_AFTER_MS = 120
/** More notes than this help nobody, and slow the page down. */
const MAX_NOTES = 200

const byId = (id) => document.getElementById(id)
const input = byId("text")
const marks = byId("marks")
const notes = byId("notes")
const summary = byId("summary")
const buttons = { fixAll: byId("fix-all"), undo: byId("undo"), copy: byId("copy"), clear: byId("clear") }

let findings = []
let before = []
let timer = 0

function element(tag, className, text) {
  const node = document.createElement(tag)
  if (className) node.className = className
  if (text !== undefined) node.textContent = text
  return node
}

/* The marks on the sheet */

function drawMarks(text, done) {
  const parts = [...findings.map((finding, i) => ({ ...finding, i })), ...(done ? [done] : [])].sort((a, b) => a.start - b.start)
  const nodes = []
  let at = 0
  for (const part of parts) {
    if (part.start < at) continue
    nodes.push(text.slice(at, part.start))
    const node = element("span", part === done ? "done" : `mark ${part.level}`, text.slice(part.start, part.end))
    if (part !== done) node.dataset.i = part.i
    nodes.push(node)
    at = part.end
  }
  // The last line of a textarea has its full height even when it is empty.
  marks.replaceChildren(...nodes, text.slice(at), "\n")
  placeLabels()
}

const ruler = document.createElement("canvas").getContext("2d")

/** Puts each correction above its words: inside the sheet, and never over the one before it. */
function placeLabels() {
  const all = [...marks.querySelectorAll(".mark")].filter((mark) => findings[mark.dataset.i].suggestion !== null)
  all.forEach((mark) => mark.removeAttribute("data-label"))
  const style = getComputedStyle(marks)
  const hand = getComputedStyle(document.documentElement).getPropertyValue("--pencil-hand")
  ruler.font = `${style.fontSize} ${hand}`
  const box = marks.getBoundingClientRect()
  const edge = box.right - 8
  const places = all.map((mark) => {
    const label = findings[mark.dataset.i].suggestion.trim()
    const { left, top } = mark.getClientRects()[0]
    return { mark, label, left, top, width: ruler.measureText(label).width }
  })
  let last = { top: -Infinity, right: 0 }
  for (const { mark, label, left, top, width } of places) {
    const free = Math.abs(top - last.top) < 4 ? last.right + 10 : box.left + 8
    const x = Math.max(free, Math.min(left, edge - width))
    if (x + width > edge) continue
    mark.dataset.label = label
    mark.style.setProperty("--shift", `${x - left}px`)
    last = { top, right: x + width }
  }
}

/* The notes in the margin */

const count = (n, what) => `${n} ${what}`

function describe(text) {
  if (text.trim() === "") return ["Paste your press release on the sheet.", "The corrections show up here."]
  if (!looksEnglish(text)) return ["This does not look like English.", "The rules are only for English."]
  if (findings.length === 0) return ["No AP style mistakes found.", "Read it once more yourself: not every mistake can be found."]
  const toFix = findings.filter((f) => f.level === "fix").length
  const { score } = scoreText(text, findings)
  return [`${count(toFix, "to fix")}, ${count(findings.length - toFix, "to review")}`, `Score ${score} out of 100`]
}

function makeNote(finding, i) {
  const note = element("li", finding.level)
  note.dataset.i = i
  const change = element("button", "change")
  change.type = "button"
  change.append(element("span", "hidden", "Show in the text: "), element("del", "", finding.quote.trim()))
  if (finding.suggestion !== null) change.append(element("span", "hidden", " becomes "), element("ins", "", finding.suggestion.trim()))
  change.addEventListener("click", () => showInText(i))
  note.append(change)
  if (finding.suggestion !== null) {
    const fix = element("button", "fix", "Fix")
    fix.type = "button"
    fix.setAttribute("aria-label", `Fix: ${finding.quote.trim()}`)
    fix.addEventListener("click", () => fixOne(i))
    note.append(fix)
  }
  note.append(element("p", "why", finding.why))
  return note
}

function drawNotes(text) {
  const [title, detail] = describe(text)
  summary.replaceChildren(title, element("span", "", detail))
  const shown = findings.slice(0, MAX_NOTES).map(makeNote)
  const more = findings.length - shown.length
  notes.replaceChildren(...shown, ...(more > 0 ? [element("li", "", `${more} more further down. Fix some of these first.`)] : []))
}

function check(done = null) {
  clearTimeout(timer)
  const text = input.value
  findings = looksEnglish(text) ? checkText(text) : []
  drawMarks(text, done)
  drawNotes(text)
  const sure = findings.filter((f) => f.level === "fix" && f.suggestion !== null).length
  buttons.fixAll.textContent = sure > 0 ? `Fix all ${sure}` : "Fix all"
  buttons.fixAll.disabled = sure === 0
  buttons.undo.disabled = before.length === 0
  buttons.copy.disabled = text === ""
  buttons.clear.disabled = text === ""
}

/* What the person does */

function setActive(i) {
  for (const node of document.querySelectorAll(".mark, .notes li")) node.classList.toggle("active", i !== null && node.dataset.i === String(i))
}

function showInText(i) {
  setActive(i)
  marks.querySelector(`.mark[data-i="${i}"]`)?.scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" })
}

function change(text, done = null) {
  before = [...before, input.value]
  input.value = text
  check(done)
}

function fixOne(i) {
  const { start, end, suggestion } = findings[i]
  change(input.value.slice(0, start) + suggestion + input.value.slice(end), { start, end: start + suggestion.length })
  // The button that was pressed is gone: the next note takes its place.
  const next = notes.querySelectorAll("button.fix")
  next[Math.min(i, next.length - 1)]?.focus({ preventScroll: true })
}

input.addEventListener("input", () => {
  clearTimeout(timer)
  timer = setTimeout(check, CHECK_AFTER_MS)
  // Until the check is done, the old marks would stand at the wrong words.
  marks.replaceChildren(input.value, "\n")
})

/** The note of the words that the cursor is in. */
function followCursor() {
  if (document.activeElement !== input) return
  const at = input.selectionStart
  const i = findings.findIndex((f) => f.start <= at && at <= f.end)
  setActive(i < 0 ? null : i)
  const note = i < 0 ? null : notes.children[i]
  const column = document.querySelector(".notes")
  if (note && column.scrollHeight > column.clientHeight) column.scrollTo({ top: note.offsetTop - column.offsetTop - 80 })
}
document.addEventListener("selectionchange", followCursor)
input.addEventListener("click", followCursor)

notes.addEventListener("pointerover", (event) => {
  const note = event.target.closest("li[data-i]")
  if (note) setActive(note.dataset.i)
})
notes.addEventListener("focusin", (event) => setActive(event.target.closest("li")?.dataset.i ?? null))

buttons.fixAll.addEventListener("click", () => change(fixText(input.value).text))
buttons.undo.addEventListener("click", () => {
  input.value = before.at(-1) ?? input.value
  before = before.slice(0, -1)
  check()
})
buttons.clear.addEventListener("click", () => {
  change("")
  input.focus()
})
buttons.copy.addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(input.value)
    buttons.copy.textContent = "Copied"
  } catch {
    input.select()
    buttons.copy.textContent = "Press Ctrl or Cmd and C"
  }
  setTimeout(() => (buttons.copy.textContent = "Copy text"), 2000)
})

new ResizeObserver(placeLabels).observe(marks)
document.fonts.ready.then(placeLabels)

// After a reload, browsers put back what was typed.
if (input.value === "") input.value = SAMPLE
check()
