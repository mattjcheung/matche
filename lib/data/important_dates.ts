/**
 * Public holidays and busy periods by place, for the calendar. Checked against:
 *   Australia  fairwork.gov.au (2027 public holidays), australia.com (school holidays)
 *   Japan      cao.go.jp holiday file
 *   Hong Kong  gov.hk general holidays for 2027
 *   China      State Council notice of 5 Nov 2026 (2027 holiday arrangements)
 * To add a year or a place, add rows here and move COVERED_TO.
 */
export const PLACES = ["AU", "JP", "HK", "CN"] as const;
export type PlaceCode = (typeof PLACES)[number];

export const PLACE_NAME: Record<PlaceCode, string> = { AU: "Australia", JP: "Japan", HK: "Hong Kong", CN: "China" };

/** Days celebrated in most of the world, shown once with no country label. */
export const UNIVERSAL = "ALL";
export type DateScope = PlaceCode | typeof UNIVERSAL;

/** First and last days the lists below cover. */
export const COVERED_FROM = "2026-12-19";
export const COVERED_TO = "2027-12-31";

export type AuState = "ACT" | "NSW" | "NT" | "QLD" | "SA" | "TAS" | "VIC" | "WA";

export interface ImportantDate {
  place: DateScope;
  title: string;
  start: string;
  /** Last day, inclusive. Same as `start` for single days. */
  end: string;
  /** `holiday`: offices and many shops close. `busy`: crowds and higher prices. */
  kind: "holiday" | "busy";
  /** Australian states it applies to; missing means everywhere. */
  states?: AuState[];
}

type Extra = { to?: string; busy?: boolean; states?: AuState[] };
const on = (place: DateScope, start: string, title: string, { to, busy, states }: Extra = {}): ImportantDate => ({
  place,
  title,
  start,
  end: to ?? start,
  kind: busy ? "busy" : "holiday",
  ...(states && { states }),
});

export const importantDates: ImportantDate[] = [
  /* ----------------------------------------------------------- Everywhere
     Don't repeat these under a country. Not every country has the day off. */
  on(UNIVERSAL, "2026-12-25", "Christmas Day"),
  on(UNIVERSAL, "2026-12-31", "New Year’s Eve"),
  on(UNIVERSAL, "2027-01-01", "New Year’s Day"),
  on(UNIVERSAL, "2027-03-28", "Easter Sunday"),
  on(UNIVERSAL, "2027-12-25", "Christmas Day"),
  on(UNIVERSAL, "2027-12-31", "New Year’s Eve"),

  /* ------------------------------------------------------------ Australia */
  on("AU", "2026-12-26", "Boxing Day"),
  on("AU", "2026-12-28", "Boxing Day (extra day)"),
  on("AU", "2026-12-19", "Summer school holidays (dates vary by state)", { to: "2027-01-26", busy: true }),
  on("AU", "2027-01-26", "Australia Day"),
  on("AU", "2027-03-01", "Labour Day", { states: ["WA"] }),
  on("AU", "2027-03-08", "Labour Day", { states: ["VIC"] }),
  on("AU", "2027-03-08", "Canberra Day", { states: ["ACT"] }),
  on("AU", "2027-03-08", "Adelaide Cup Day", { states: ["SA"] }),
  on("AU", "2027-03-08", "Eight Hours Day", { states: ["TAS"] }),
  on("AU", "2027-03-26", "Good Friday"),
  on("AU", "2027-03-27", "Easter Saturday", { states: ["ACT", "NSW", "NT", "QLD", "SA", "VIC"] }),
  on("AU", "2027-03-29", "Easter Monday"),
  on("AU", "2027-04-25", "Anzac Day"),
  on("AU", "2027-04-26", "Anzac Day (Monday holiday)", { states: ["ACT", "NSW", "NT", "QLD", "WA"] }),
  on("AU", "2027-05-03", "Labour Day", { states: ["QLD"] }),
  on("AU", "2027-05-03", "May Day", { states: ["NT"] }),
  on("AU", "2027-05-31", "Reconciliation Day", { states: ["ACT"] }),
  on("AU", "2027-06-07", "Western Australia Day", { states: ["WA"] }),
  on("AU", "2027-06-14", "King’s Birthday", { states: ["ACT", "NSW", "NT", "SA", "TAS", "VIC"] }),
  on("AU", "2027-08-02", "Picnic Day", { states: ["NT"] }),
  on("AU", "2027-08-11", "Royal Queensland Show (Brisbane)", { states: ["QLD"] }),
  on("AU", "2027-09-27", "King’s Birthday", { states: ["WA"] }),
  on("AU", "2027-10-04", "Labour Day", { states: ["ACT", "NSW", "SA"] }),
  on("AU", "2027-10-04", "King’s Birthday", { states: ["QLD"] }),
  on("AU", "2027-11-02", "Melbourne Cup", { states: ["VIC"] }),
  on("AU", "2027-12-26", "Boxing Day"),
  on("AU", "2027-12-27", "Christmas Day (extra day)"),
  on("AU", "2027-12-28", "Boxing Day (extra day)"),
  on("AU", "2027-03-26", "School holidays", { to: "2027-04-11", busy: true, states: ["VIC", "QLD"] }),
  on("AU", "2027-04-03", "School holidays", { to: "2027-04-12", busy: true, states: ["NT"] }),
  on("AU", "2027-04-10", "School holidays", { to: "2027-04-25", busy: true, states: ["SA", "TAS", "WA"] }),
  on("AU", "2027-04-10", "School holidays", { to: "2027-04-26", busy: true, states: ["NSW"] }),
  on("AU", "2027-04-10", "School holidays", { to: "2027-04-27", busy: true, states: ["ACT"] }),
  on("AU", "2027-06-19", "School holidays", { to: "2027-07-12", busy: true, states: ["NT"] }),
  on("AU", "2027-06-26", "School holidays", { to: "2027-07-11", busy: true, states: ["VIC", "QLD"] }),
  on("AU", "2027-07-03", "School holidays", { to: "2027-07-18", busy: true, states: ["NSW", "SA", "TAS", "WA"] }),
  on("AU", "2027-07-03", "School holidays", { to: "2027-07-19", busy: true, states: ["ACT"] }),
  on("AU", "2027-09-18", "School holidays", { to: "2027-10-03", busy: true, states: ["VIC", "QLD"] }),
  on("AU", "2027-09-18", "School holidays", { to: "2027-10-04", busy: true, states: ["NT"] }),
  on("AU", "2027-09-25", "School holidays", { to: "2027-10-10", busy: true, states: ["NSW", "SA", "TAS", "WA"] }),
  on("AU", "2027-09-25", "School holidays", { to: "2027-10-11", busy: true, states: ["ACT"] }),
  on("AU", "2027-12-10", "School holidays", { to: "2027-12-31", busy: true, states: ["NT"] }),
  on("AU", "2027-12-11", "School holidays", { to: "2027-12-31", busy: true, states: ["QLD", "SA"] }),
  on("AU", "2027-12-17", "School holidays", { to: "2027-12-31", busy: true, states: ["TAS", "WA"] }),
  on("AU", "2027-12-18", "School holidays", { to: "2027-12-31", busy: true, states: ["ACT", "NSW", "VIC"] }),

  /* ---------------------------------------------------------------- Japan */
  on("JP", "2026-12-29", "New Year closures", { to: "2027-01-03", busy: true }),
  on("JP", "2027-01-11", "Coming of Age Day"),
  on("JP", "2027-02-11", "National Foundation Day"),
  on("JP", "2027-02-23", "Emperor’s Birthday"),
  on("JP", "2027-03-21", "Vernal Equinox Day"),
  on("JP", "2027-03-22", "Vernal Equinox (extra day)"),
  on("JP", "2027-03-25", "Usual cherry blossom season (Tokyo, Kyoto)", { to: "2027-04-07", busy: true }),
  on("JP", "2027-04-29", "Golden Week", { to: "2027-05-05", busy: true }),
  on("JP", "2027-04-29", "Shōwa Day"),
  on("JP", "2027-05-03", "Constitution Day"),
  on("JP", "2027-05-04", "Greenery Day"),
  on("JP", "2027-05-05", "Children’s Day"),
  on("JP", "2027-07-19", "Marine Day"),
  on("JP", "2027-08-11", "Mountain Day"),
  on("JP", "2027-08-13", "Obon", { to: "2027-08-16", busy: true }),
  on("JP", "2027-09-20", "Respect for the Aged Day"),
  on("JP", "2027-09-23", "Autumnal Equinox Day"),
  on("JP", "2027-10-11", "Sports Day"),
  on("JP", "2027-11-03", "Culture Day"),
  on("JP", "2027-11-23", "Labour Thanksgiving Day"),
  on("JP", "2027-12-29", "New Year closures", { to: "2027-12-31", busy: true }),

  /* ------------------------------------------------------------ Hong Kong */
  on("HK", "2026-12-26", "Day after Christmas"),
  on("HK", "2027-02-06", "Lunar New Year", { to: "2027-02-09", busy: true }),
  on("HK", "2027-02-06", "Lunar New Year’s Day"),
  on("HK", "2027-02-08", "Lunar New Year, day 3"),
  on("HK", "2027-02-09", "Lunar New Year, day 4"),
  on("HK", "2027-03-26", "Good Friday"),
  on("HK", "2027-03-27", "Day after Good Friday"),
  on("HK", "2027-03-29", "Easter Monday"),
  on("HK", "2027-04-05", "Ching Ming Festival"),
  on("HK", "2027-05-01", "Labour Day"),
  on("HK", "2027-05-13", "Buddha’s Birthday"),
  on("HK", "2027-06-09", "Dragon Boat (Tuen Ng) Festival"),
  on("HK", "2027-07-01", "HKSAR Establishment Day"),
  on("HK", "2027-09-16", "Day after Mid-Autumn Festival"),
  on("HK", "2027-10-01", "National Day"),
  on("HK", "2027-10-08", "Chung Yeung Festival"),
  on("HK", "2027-12-27", "Christmas (extra day)"),

  /* ---------------------------------------------------------------- China */
  on("CN", "2027-01-01", "New Year holiday", { to: "2027-01-03" }),
  on("CN", "2027-02-05", "Spring Festival (Lunar New Year)", { to: "2027-02-13" }),
  on("CN", "2027-04-03", "Qingming Festival", { to: "2027-04-05" }),
  on("CN", "2027-05-01", "Labour Day holiday", { to: "2027-05-05" }),
  on("CN", "2027-06-09", "Dragon Boat Festival"),
  on("CN", "2027-09-15", "Mid-Autumn Festival"),
  on("CN", "2027-10-01", "National Day (Golden Week)", { to: "2027-10-07" }),
];

/* ------------------------------------------------- places typed as free text */

const STATE_WORDS: Record<AuState, string[]> = {
  ACT: ["canberra", "australian capital territory"],
  NSW: ["sydney", "new south wales", "nsw", "byron bay", "newcastle", "blue mountains"],
  NT: ["darwin", "alice springs", "uluru", "northern territory"],
  QLD: ["brisbane", "gold coast", "cairns", "queensland", "qld", "sunshine coast", "noosa", "whitsundays"],
  SA: ["adelaide", "south australia", "barossa", "kangaroo island"],
  TAS: ["hobart", "launceston", "tasmania", "freycinet", "cradle mountain"],
  VIC: ["melbourne", "victoria", "geelong", "great ocean road", "ballarat", "bendigo"],
  WA: ["perth", "western australia", "broome", "margaret river", "fremantle"],
};

const PLACE_WORDS: Record<PlaceCode, string[]> = {
  AU: ["australia"],
  JP: ["japan", "tokyo", "kyoto", "osaka", "hakone", "nara", "hiroshima", "sapporo", "hokkaido", "okinawa", "fukuoka", "nagoya", "niseko", "kanazawa", "nikko", "yokohama"],
  HK: ["hong kong", "hongkong", "kowloon", "lantau"],
  CN: ["china", "beijing", "shanghai", "guangzhou", "shenzhen", "chengdu", "xi an", "xian", "hangzhou", "guilin", "chongqing", "suzhou", "yunnan", "nanjing", "zhangjiajie"],
};

const normalise = (s: string) => ` ${s.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z]+/g, " ").trim()} `;
const mentions = (text: string, words: string[]) => words.some((w) => text.includes(` ${w} `));

export interface KnownPlace {
  code: PlaceCode;
  /** Only when an Australian state or city was named. */
  state: AuState | null;
}

/** Works out the country (and Australian state) from text like "Tokyo" or "Hobart, Australia". */
export function recognisePlace(text: string): KnownPlace | null {
  const t = normalise(text);
  // Before China, so "Hong Kong, China" is Hong Kong.
  for (const code of ["HK", "JP", "CN"] as const) if (mentions(t, PLACE_WORDS[code])) return { code, state: null };
  const country = mentions(t, PLACE_WORDS.AU);
  const state = (Object.keys(STATE_WORDS) as AuState[]).find((s) => mentions(t, STATE_WORDS[s])) ?? null;
  return country || state ? { code: "AU", state } : null;
}

/** Dates for a place. Without a state, Australia shows only what applies everywhere. */
export function datesFor(code: DateScope, states: AuState[] = []): ImportantDate[] {
  return importantDates.filter((d) => d.place === code && (!d.states || d.states.some((s) => states.includes(s))));
}
