const UNITS = ["one", "two", "three", "four", "five", "six", "seven", "eight", "nine"]
const TEENS = ["ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"]
const TENS = ["twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"]

/** "one" to "ninety-nine", with the hyphen. */
export const NUMBER_WORDS: ReadonlyMap<string, number> = new Map([
  ...UNITS.map((word, i) => [word, i + 1] as const),
  ...TEENS.map((word, i) => [word, i + 10] as const),
  ...TENS.flatMap((ten, i) => [
    [ten, (i + 2) * 10] as const,
    ...UNITS.map((unit, j) => [`${ten}-${unit}`, (i + 2) * 10 + j + 1] as const),
  ]),
])

/** The word for 1 to 9. */
export const smallNumberWord = (n: number): string => UNITS[n - 1]

/** For a pattern: longest first, so "twenty-five" is not read as "twenty". */
export const alternatives = (words: Iterable<string>): string => [...words].sort((a, b) => b.length - a.length).join("|")

interface Month {
  name: string
  /** The form AP uses when a day follows. */
  ap: string
  /** Short forms people write, without the period. */
  short: string[]
}

export const MONTHS: readonly Month[] = [
  { name: "January", ap: "Jan.", short: ["Jan"] },
  { name: "February", ap: "Feb.", short: ["Feb"] },
  { name: "March", ap: "March", short: ["Mar"] },
  { name: "April", ap: "April", short: ["Apr"] },
  { name: "May", ap: "May", short: [] },
  { name: "June", ap: "June", short: ["Jun"] },
  { name: "July", ap: "July", short: ["Jul"] },
  { name: "August", ap: "Aug.", short: ["Aug"] },
  { name: "September", ap: "Sept.", short: ["Sep", "Sept"] },
  { name: "October", ap: "Oct.", short: ["Oct"] },
  { name: "November", ap: "Nov.", short: ["Nov"] },
  { name: "December", ap: "Dec.", short: ["Dec"] },
]

const findMonth = (written: string): Month | undefined => {
  const bare = written.replace(/\.$/, "")
  return MONTHS.find((m) => m.name === bare || m.short.includes(bare))
}

/** "December" or "Dec" as it is written before a day: "Dec." */
export const apMonth = (written: string): string => findMonth(written)?.ap ?? written
export const fullMonth = (written: string): string => findMonth(written)?.name ?? written

export const WEEKDAYS: ReadonlyMap<string, string> = new Map([
  ["Mon", "Monday"],
  ["Tue", "Tuesday"],
  ["Tues", "Tuesday"],
  ["Wed", "Wednesday"],
  ["Thu", "Thursday"],
  ["Thur", "Thursday"],
  ["Thurs", "Thursday"],
  ["Fri", "Friday"],
  ["Sat", "Saturday"],
  ["Sun", "Sunday"],
])

export interface UsState {
  name: string
  postal: string
  /** The short form AP uses in datelines. Eight states have none. */
  ap: string
}

const STATE_ROWS = `Alabama AL Ala.|Alaska AK|Arizona AZ Ariz.|Arkansas AR Ark.|California CA Calif.|Colorado CO Colo.|Connecticut CT Conn.
Delaware DE Del.|Florida FL Fla.|Georgia GA Ga.|Hawaii HI|Idaho ID|Illinois IL Ill.|Indiana IN Ind.|Iowa IA|Kansas KS Kan.|Kentucky KY Ky.
Louisiana LA La.|Maine ME|Maryland MD Md.|Massachusetts MA Mass.|Michigan MI Mich.|Minnesota MN Minn.|Mississippi MS Miss.|Missouri MO Mo.
Montana MT Mont.|Nebraska NE Neb.|Nevada NV Nev.|New Hampshire NH N.H.|New Jersey NJ N.J.|New Mexico NM N.M.|New York NY N.Y.
North Carolina NC N.C.|North Dakota ND N.D.|Ohio OH|Oklahoma OK Okla.|Oregon OR Ore.|Pennsylvania PA Pa.|Rhode Island RI R.I.
South Carolina SC S.C.|South Dakota SD S.D.|Tennessee TN Tenn.|Texas TX|Utah UT|Vermont VT Vt.|Virginia VA Va.|Washington WA Wash.
West Virginia WV W.Va.|Wisconsin WI Wis.|Wyoming WY Wyo.|District of Columbia DC D.C.`

export const US_STATES: readonly UsState[] = STATE_ROWS.split(/\||\n/).map((row) => {
  const [, name, postal, ap] = /^(.+?) ([A-Z]{2})(?: (\S+))?$/.exec(row) as RegExpExecArray
  return { name, postal, ap: ap ?? name }
})

const bareState = (written: string): string => written.replace(/\./g, "").toLowerCase()

/** "CA", "Calif.", "California" or "CALIFORNIA". */
export const findState = (written: string): UsState | undefined =>
  US_STATES.find((s) => [s.name, s.postal, s.ap].some((form) => bareState(form) === bareState(written)))

/** Cities AP names without their state in a dateline, with the state they are in. */
export const DATELINE_CITIES: ReadonlyMap<string, string> = new Map([
  ["ATLANTA", "GA"], ["BALTIMORE", "MD"], ["BOSTON", "MA"], ["CHICAGO", "IL"], ["CINCINNATI", "OH"], ["CLEVELAND", "OH"],
  ["DALLAS", "TX"], ["DENVER", "CO"], ["DETROIT", "MI"], ["HONOLULU", "HI"], ["HOUSTON", "TX"], ["INDIANAPOLIS", "IN"],
  ["LAS VEGAS", "NV"], ["LOS ANGELES", "CA"], ["MIAMI", "FL"], ["MILWAUKEE", "WI"], ["MINNEAPOLIS", "MN"], ["NEW ORLEANS", "LA"],
  ["NEW YORK", "NY"], ["OKLAHOMA CITY", "OK"], ["PHILADELPHIA", "PA"], ["PHOENIX", "AZ"], ["PITTSBURGH", "PA"], ["ST. LOUIS", "MO"],
  ["SALT LAKE CITY", "UT"], ["SAN ANTONIO", "TX"], ["SAN DIEGO", "CA"], ["SAN FRANCISCO", "CA"], ["SEATTLE", "WA"], ["WASHINGTON", "DC"],
])

/** Words that make up a job title. Lowercase; compared without regard to case. */
export const JOB_TITLE_WORDS: ReadonlySet<string> = new Set(
  `chief executive operating financial marketing technology revenue product information officer president vice senior managing general
   assistant associate deputy regional global interim acting principal director manager founder co-founder cofounder chairman chairwoman
   chairperson chair partner head editor owner spokesperson spokesman spokeswoman`.split(/\s+/),
)
