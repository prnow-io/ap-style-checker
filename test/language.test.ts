import { looksEnglish } from "../src/language.js"

const SAMPLES = {
  en: "Acme, a maker of hand tools, opened a new plant in Austin on Tuesday. The company said it will hire 40 people by the end of the year and that the first tools from the plant will ship to stores in March.",
  list: "Acme opens plant. New tools: hammers, saws, drills. Contact Jane Doe, press office, Austin, Texas. Phone and email on the website. Photos by John Roe for Acme.",
  es: "Acme, un fabricante de herramientas, abrió el martes una nueva planta en Austin. La empresa dijo que contratará a 40 personas antes de fin de año y que las primeras herramientas llegarán a las tiendas en marzo.",
  fr: "Acme, un fabricant d'outils, a ouvert mardi une nouvelle usine à Austin. L'entreprise a déclaré qu'elle embaucherait 40 personnes avant la fin de l'année et que les premiers outils arriveront dans les magasins en mars.",
  de: "Acme, ein Hersteller von Werkzeugen, hat am Dienstag ein neues Werk in Austin eröffnet. Das Unternehmen will bis Ende des Jahres 40 Menschen einstellen, und die ersten Werkzeuge sollen im März in die Läden kommen.",
  ja: "アクメは火曜日、オースティンに新しい工場を開設した。 同社は年末までに 四十人を 雇用する 予定で、 最初の 工具は 三月に 店頭に 並ぶ 見込みだと 発表した と 述べた。",
}

it.each([["en", true], ["list", true], ["es", false], ["fr", false], ["de", false], ["ja", false]] as const)("%s → %s", (language, english) =>
  expect(looksEnglish(SAMPLES[language])).toBe(english))

it("gives a very short text the benefit of the doubt", () => {
  expect(looksEnglish("Acme Opens Plant")).toBe(true)
  expect(looksEnglish("Acme Opens Plant. Acme sold three saws. Then Jane Roe spoke about new tools, prices, stores.")).toBe(true)
  expect(looksEnglish("")).toBe(true)
})

it("knows another script in a short text too", () => {
  expect(looksEnglish("アクメは火曜日、オースティンに新しい工場を開設した。")).toBe(false)
})
