const COMMON = new Set("the and of to with that by from its has will it are be was for said".split(" "))
/** With fewer words, an English text may well hold none of the common ones. */
const MIN_WORDS = 25
const MIN_LATIN = 0.8
const MIN_COMMON = 0.06

/** Good enough to turn away a text in another language. A very short text in Latin letters passes. */
export function looksEnglish(text: string): boolean {
  const letters = text.match(/\p{L}/gu) ?? []
  const latin = text.match(/\p{Script=Latin}/gu) ?? []
  if (letters.length > 0 && latin.length / letters.length < MIN_LATIN) return false
  const words = text.toLowerCase().split(/\s+/).filter(Boolean)
  if (words.length < MIN_WORDS) return true
  const common = words.filter((word) => COMMON.has(word.replace(/[^a-z]/g, ""))).length
  return common / words.length >= MIN_COMMON
}
