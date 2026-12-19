// Awards season 2026–27 dataset. Results researched as of Dec 19, 2026.
export type Cat =
  | "pic"
  | "dir"
  | "act"
  | "actr"
  | "sact"
  | "sactr"
  | "oscr"
  | "ascr"
  | "intl"
  | "anim"
  | "doc"
  | "scr"
  | "cast";

export const CATS: { id: Cat; label: string; person: boolean }[] = [
  { id: "pic", label: "Picture", person: false },
  { id: "dir", label: "Director", person: true },
  { id: "act", label: "Actor", person: true },
  { id: "actr", label: "Actress", person: true },
  { id: "sact", label: "Supporting Actor", person: true },
  { id: "sactr", label: "Supporting Actress", person: true },
  { id: "oscr", label: "Original Screenplay", person: false },
  { id: "ascr", label: "Adapted Screenplay", person: false },
  { id: "intl", label: "International Feature", person: false },
  { id: "anim", label: "Animated Feature", person: false },
  { id: "doc", label: "Documentary Feature", person: false },
];
export const catLabel = (c: string) =>
  CATS.find((x) => x.id === c)?.label ??
  (c === "cast" ? "Cast / Ensemble" : c === "scr" ? "Screenplay" : c);

export interface Film {
  id: string;
  title: string;
  dist?: string;
  country?: string;
  intl?: boolean;
  doc?: boolean;
  anim?: boolean;
  brit?: boolean;
  scr?: "o" | "a";
  fest?: string;
}

const F = (id: string, title: string, o: Partial<Film> = {}): Film => ({
  id,
  title,
  ...o,
});

export const FILMS: Film[] = [
  F("odyssey", "The Odyssey", { dist: "Universal", scr: "a", fest: "" }),
  F("invite", "The Invite", { dist: "A24", scr: "a", fest: "Sundance" }),
  F("bola", "La Bola Negra", {
    dist: "Netflix",
    country: "Spain",
    intl: true,
    scr: "a",
    fest: "Cannes / TIFF",
  }),
  F("possible", "Possible Love", {
    country: "South Korea",
    intl: true,
    scr: "o",
    fest: "Venice",
  }),
  F("ycse", "You Can See Everything", { dist: "A24", doc: true }),
  F("whn", "Wild Horse Nine", {
    dist: "Searchlight",
    scr: "o",
    brit: true,
    fest: "Venice",
  }),
  F("phm", "Project Hail Mary", { dist: "Amazon MGM", scr: "a" }),
  F("debut", "The Debut", { dist: "A24", scr: "o" }),
  F("elsinore", "Elsinore", {
    dist: "Focus",
    scr: "o",
    brit: true,
    fest: "TIFF",
  }),
  F("iplay", "I Play Rocky", { dist: "Amazon MGM", scr: "o", fest: "TIFF" }),
  F("dune3", "Dune: Part Three", { dist: "Warner Bros.", scr: "a" }),
  F("sudden", "All of a Sudden", {
    dist: "Neon",
    country: "Japan",
    intl: true,
    scr: "a",
    fest: "Cannes",
  }),
  F("fjord", "Fjord", {
    dist: "Neon",
    country: "Romania",
    intl: true,
    scr: "o",
    fest: "Cannes",
  }),
  F("minotaur", "Minotaur", {
    country: "France",
    intl: true,
    scr: "o",
    fest: "Cannes",
  }),
  F("fatherland", "Fatherland", {
    country: "Poland",
    intl: true,
    scr: "o",
    fest: "Cannes",
  }),
  F("rose", "Rose", {
    country: "Austria",
    intl: true,
    scr: "o",
    fest: "Berlin",
  }),
  F("clubkid", "Club Kid", { dist: "A24", scr: "o", fest: "NYFF" }),
  F("obsession", "Obsession", { scr: "o" }),
  F("artificial", "Artificial", { scr: "o" }),
  F("mouse", "Mouse", { scr: "o" }),
  F("josephine", "Josephine", { scr: "o", fest: "Sundance" }),
  F("queen", "Queen at Sea", { scr: "o", brit: true, fest: "Berlin" }),
  F("ymymym", "Your Mother Your Mother Your Mother", { scr: "o" }),
  F("tlc", "Tender Loving Care", { scr: "o", brit: true }),
  F("clarissa", "Clarissa", { scr: "a" }),
  F("paper", "Paper Tiger", { scr: "o" }),
  F("pickpocket", "The Only Living Pickpocket in New York", { scr: "o" }),
  F("disclosure", "Disclosure Day", { dist: "Universal", scr: "o" }),
  F("cliff", "The Further Mis-Adventures of Cliff Booth", { scr: "o" }),
  F("digger", "Digger", { scr: "o" }),
  F("primetime", "Primetime", { scr: "o" }),
  F("behemoth", "Behemoth!", { scr: "o" }),
  F("gentle", "Gentle Monster", { scr: "o" }),
  F("wicker", "Wicker", { scr: "o" }),
  F("drama", "The Drama", { scr: "o" }),
  F("camp", "Teenage Sex and Death at Camp Miasma", { scr: "o" }),
  F("tony", "Tony", { scr: "o" }),
  F("heartbeast", "Heart of the Beast", { scr: "o" }),
  F("beingheumann", "Being Heumann", { scr: "o", fest: "TIFF" }),
  F("buildings", "I See Buildings Fall Like Lightning", {
    brit: true,
    scr: "o",
  }),
  F("yellow", "Yellow Letters", {
    intl: true,
    country: "Germany",
    fest: "Berlin",
  }),
  F("womanunknown", "Woman Unknown", {
    intl: true,
    country: "Denmark",
    fest: "Venice",
  }),
  F("coward", "Coward", { intl: true, country: "Belgium", fest: "Cannes" }),
  F("benimana", "Ben'Imana", { intl: true, country: "Rwanda", fest: "Cannes" }),
  F("dreamed", "The Dreamed Adventure", {
    intl: true,
    country: "Bulgaria",
    fest: "Cannes",
  }),
  F("gradiva", "La Gradiva", { intl: true, country: "France" }),
  F("everytime", "Everytime", {
    intl: true,
    country: "Austria",
    fest: "Cannes",
  }),
  F("adultsup", "Adult Supervision", { intl: true, country: "Sweden" }),
  F("filipinana", "Filipiñana", { intl: true, country: "Philippines" }),
  F("middleeast", "Once Upon a Time in the Middle East", {
    intl: true,
    country: "China",
  }),
  F("rehearsals", "Rehearsals for a Revolution", {
    intl: true,
    doc: true,
    country: "UK",
  }),
  F("harlem", "Once Upon a Time in Harlem", { doc: true }),
  F("naza", "NAZA", { doc: true, fest: "Venice" }),
  F("foxpink", "A Fox Under a Pink Moon", { doc: true }),
  F("amdoctor", "American Doctor", { doc: true }),
  F("oneinmillion", "One in a Million", { doc: true }),
  F("tohold", "To Hold a Mountain", { doc: true, fest: "Sundance" }),
  F("musk", "Musk", { doc: true }),
  F("askejean", "Ask E. Jean", { doc: true }),
  F("bend", "The Bend in the River", { doc: true }),
  F("birdswar", "Birds of War", { doc: true }),
  F("fourteenth", "14th", { doc: true }),
  F("remake", "Remake", { doc: true }),
  F("stealstory", "Steal This Story, Please!", { doc: true }),
  F("runasimi", "Runa Simi", { doc: true }),
  F("wildwood", "Wildwood", { anim: true }),
  F("coyote", "Coyote vs. Acme", { anim: true }),
  F("ironboy", "Iron Boy", { anim: true }),
  F("toystory5", "Toy Story 5", { anim: true }),
  F("raygunn", "Ray Gunn", { anim: true }),
  F("tangles", "Tangles", { anim: true }),
  F("hoppers", "Hoppers", { anim: true }),
  F("latefame", "Late Fame"),
  F("mistygreen", "Misty Green"),
  F("unioncounty", "Union County"),
  F("bedford", "Bedford Park"),
  F("huntress", "The Huntress"),
  F("atonement", "Atonement"),
  F("bluefilm", "Blue Film"),
  F("ifigo", "If I Go Will They Miss Me"),
  F("salvation", "Salvation", { intl: true, fest: "Berlin" }),
  F("dau", "DAU", { intl: true, fest: "Venice" }),
  F("shamemoney", "Shame and Money", { intl: true, fest: "Sundance" }),
  F("nuisancebear", "Nuisance Bear", { doc: true, fest: "Sundance" }),
  F("billevans", "Everybody Digs Bill Evans", { fest: "Berlin" }),
  F("darlene", "Darlene Love: I Know Where I've Been", {
    doc: true,
    fest: "TIFF",
  }),
  F("blueheron", "Blue Heron"),
];
export const filmById: Record<string, Film> = Object.fromEntries(
  FILMS.map((f) => [f.id, f]),
);

export type Tier = "S" | "A" | "B" | "C" | "D";
export const TIERS: Record<Tier, string> = {
  S: "Industry guilds & BAFTA",
  A: "Televised precursors",
  B: "Major critics & honors",
  C: "Festivals & shortlists",
  D: "Regional critics",
};

export type Status = "announced" | "noms" | "upcoming";
export interface Body {
  id: string;
  name: string;
  short: string;
  tier: Tier;
  weight: number;
  date: string;
  status: Status;
  kind: "critics" | "industry" | "festival" | "target" | "honors";
  uk?: boolean;
  cats?: Cat[];
  note?: string;
}
const B = (
  id: string,
  name: string,
  short: string,
  tier: Tier,
  weight: number,
  date: string,
  status: Status,
  kind: Body["kind"],
  o: Partial<Body> = {},
): Body => ({ id, name, short, tier, weight, date, status, kind, ...o });

const ALL: Cat[] = [
  "pic",
  "dir",
  "act",
  "actr",
  "sact",
  "sactr",
  "oscr",
  "ascr",
  "intl",
  "anim",
  "doc",
];
const ACTING: Cat[] = ["act", "actr", "sact", "sactr", "cast"];

export const BODIES: Body[] = [
  // Festivals
  B(
    "sundance",
    "Sundance Film Festival",
    "Sundance",
    "C",
    1.5,
    "2026-01-30",
    "announced",
    "festival",
  ),
  B(
    "berlin",
    "Berlin International Film Festival",
    "Berlinale",
    "C",
    1.5,
    "2026-02-21",
    "announced",
    "festival",
  ),
  B(
    "cannes",
    "Cannes Film Festival",
    "Cannes",
    "C",
    2.5,
    "2026-05-23",
    "announced",
    "festival",
  ),
  B(
    "venice",
    "Venice Film Festival",
    "Venice",
    "C",
    2.5,
    "2026-09-12",
    "announced",
    "festival",
  ),
  B(
    "tiff",
    "TIFF People's Choice Award",
    "TIFF PCA",
    "C",
    3.5,
    "2026-09-20",
    "announced",
    "festival",
  ),
  // Early critics / honors
  B(
    "gotham",
    "Gotham Awards",
    "Gotham",
    "B",
    2.5,
    "2026-11-30",
    "announced",
    "honors",
  ),
  B(
    "nyfcc",
    "New York Film Critics Circle",
    "NYFCC",
    "B",
    3.5,
    "2026-12-01",
    "announced",
    "critics",
  ),
  B(
    "nbr",
    "National Board of Review",
    "NBR",
    "B",
    3.5,
    "2026-12-02",
    "announced",
    "honors",
  ),
  B(
    "spirit",
    "Independent Spirit Awards",
    "Spirit",
    "B",
    2,
    "2026-12-02",
    "noms",
    "honors",
    {
      note: "Ceremony Mar 6, 2027",
      cats: [
        "pic",
        "dir",
        "act",
        "actr",
        "sact",
        "sactr",
        "oscr",
        "intl",
        "doc",
      ],
    },
  ),
  B(
    "afi",
    "AFI Awards Top 10",
    "AFI",
    "B",
    3,
    "2026-12-03",
    "announced",
    "honors",
    { note: "List-based honor" },
  ),
  B(
    "cca",
    "Critics Choice Awards",
    "CCA",
    "A",
    5,
    "2026-12-04",
    "noms",
    "critics",
    { note: "Winners Jan 3, 2027", cats: ALL },
  ),
  B(
    "lafca",
    "Los Angeles Film Critics Association",
    "LAFCA",
    "B",
    3.5,
    "2026-12-06",
    "announced",
    "critics",
  ),
  B(
    "wafca",
    "Washington DC Area Film Critics",
    "WAFCA",
    "D",
    1,
    "2026-12-06",
    "announced",
    "critics",
  ),
  B(
    "bifa",
    "British Independent Film Awards",
    "BIFA",
    "C",
    1.5,
    "2026-12-06",
    "announced",
    "honors",
    { uk: true },
  ),
  B("gg", "Golden Globes", "Globes", "A", 4.5, "2026-12-07", "noms", "target", {
    note: "Ceremony Jan 10, 2027",
  }),
  B(
    "cfca",
    "Chicago Film Critics Association",
    "CFCA",
    "D",
    1.5,
    "2026-12-10",
    "announced",
    "critics",
  ),
  B(
    "oscars_sl",
    "Oscar Shortlists",
    "Shortlist",
    "C",
    3,
    "2026-12-15",
    "announced",
    "industry",
    { note: "International & Documentary 15-film lists" },
  ),
  B(
    "london",
    "London Critics' Circle",
    "London Critics",
    "B",
    2.5,
    "2026-12-16",
    "noms",
    "critics",
    {
      uk: true,
      note: "Winners Feb 7, 2027",
      cats: ["pic", "dir", "act", "actr", "sact", "sactr", "intl", "doc"],
    },
  ),
  // Regional critics (from aggregated tally)
  B(
    "aafca",
    "African American Film Critics Association",
    "AAFCA",
    "D",
    1,
    "2026-12-09",
    "announced",
    "critics",
  ),
  B(
    "afcc",
    "Atlanta Film Critics Circle",
    "Atlanta",
    "D",
    1,
    "2026-12-02",
    "announced",
    "critics",
  ),
  B(
    "afca",
    "Austin Film Critics Association",
    "Austin",
    "D",
    1,
    "2026-12-17",
    "announced",
    "critics",
  ),
  B(
    "bsfc",
    "Boston Society of Film Critics",
    "Boston",
    "D",
    1.5,
    "2026-12-13",
    "announced",
    "critics",
  ),
  B(
    "dfwfca",
    "Dallas-Fort Worth Film Critics",
    "DFW",
    "D",
    1,
    "2026-12-15",
    "announced",
    "critics",
  ),
  B(
    "ffcc",
    "Florida Film Critics Circle",
    "Florida",
    "D",
    1,
    "2026-12-17",
    "announced",
    "critics",
  ),
  B(
    "kcfcc",
    "Kansas City Film Critics Circle",
    "Kansas City",
    "D",
    1,
    "2026-12-06",
    "announced",
    "critics",
  ),
  B(
    "lvfcs",
    "Las Vegas Film Critics Society",
    "Las Vegas",
    "D",
    0.75,
    "2026-12-18",
    "announced",
    "critics",
  ),
  B(
    "mmcg",
    "Michigan Movie Critics Guild",
    "Michigan",
    "D",
    0.75,
    "2026-12-07",
    "announced",
    "critics",
  ),
  B(
    "nyfco",
    "New York Film Critics Online",
    "NYFCO",
    "D",
    1,
    "2026-12-14",
    "announced",
    "critics",
  ),
  B(
    "pcc",
    "Phoenix Critics Circle",
    "Phoenix",
    "D",
    0.75,
    "2026-12-19",
    "announced",
    "critics",
  ),
  B(
    "sdfcs",
    "San Diego Film Critics Society",
    "San Diego",
    "D",
    0.75,
    "2026-12-15",
    "announced",
    "critics",
  ),
  B(
    "sfbafcc",
    "San Francisco Bay Area Film Critics",
    "SF Bay Area",
    "D",
    1,
    "2026-12-13",
    "announced",
    "critics",
  ),
  B(
    "sfcs",
    "Seattle Film Critics Society",
    "Seattle",
    "D",
    1,
    "2026-12-14",
    "announced",
    "critics",
  ),
  B(
    "sefca",
    "Southeastern Film Critics Association",
    "Southeastern",
    "D",
    1,
    "2026-12-15",
    "announced",
    "critics",
  ),
  B(
    "tfca",
    "Toronto Film Critics Association",
    "Toronto",
    "D",
    1,
    "2026-12-13",
    "announced",
    "critics",
  ),
  // Upcoming (what-if targets)
  B(
    "cca_w",
    "Critics Choice Awards — winners",
    "CCA (W)",
    "A",
    5,
    "2027-01-03",
    "upcoming",
    "critics",
    { cats: ALL },
  ),
  B(
    "sag_n",
    "Actor Awards (SAG) — nominations",
    "Actor Awards (N)",
    "S",
    6,
    "2027-01-06",
    "upcoming",
    "industry",
    { cats: ACTING },
  ),
  B(
    "dga_n",
    "Directors Guild — nominations",
    "DGA (N)",
    "S",
    6,
    "2027-01-07",
    "upcoming",
    "industry",
    { cats: ["dir"] },
  ),
  B(
    "pga_n",
    "Producers Guild — nominations",
    "PGA (N)",
    "S",
    6,
    "2027-01-08",
    "upcoming",
    "industry",
    { cats: ["pic", "anim", "doc"] },
  ),
  B(
    "gg_w",
    "Golden Globes — winners",
    "Globes (W)",
    "A",
    4.5,
    "2027-01-10",
    "upcoming",
    "target",
    { cats: ALL },
  ),
  B(
    "wga_n",
    "Writers Guild — nominations",
    "WGA (N)",
    "S",
    4,
    "2027-01-15",
    "upcoming",
    "industry",
    { cats: ["oscr", "ascr"], note: "Date TBA" },
  ),
  B(
    "bafta_n",
    "BAFTA — nominations",
    "BAFTA (N)",
    "S",
    6,
    "2027-01-19",
    "upcoming",
    "target",
    { uk: true, cats: ALL },
  ),
  B(
    "oscar_n",
    "Academy Awards — nominations",
    "Oscars (N)",
    "S",
    0,
    "2027-01-21",
    "upcoming",
    "target",
    { cats: ALL },
  ),
  B(
    "dga_w",
    "Directors Guild — winner",
    "DGA (W)",
    "S",
    10,
    "2027-02-06",
    "upcoming",
    "industry",
    { cats: ["dir"], note: "Date TBA" },
  ),
  B(
    "london_w",
    "London Critics' Circle — winners",
    "London (W)",
    "B",
    2.5,
    "2027-02-07",
    "upcoming",
    "critics",
    {
      uk: true,
      cats: ["pic", "dir", "act", "actr", "sact", "sactr", "intl", "doc"],
    },
  ),
  B(
    "wga_w",
    "Writers Guild — winners",
    "WGA (W)",
    "S",
    6,
    "2027-02-14",
    "upcoming",
    "industry",
    { cats: ["oscr", "ascr"], note: "Date TBA" },
  ),
  B(
    "bafta_w",
    "BAFTA — winners",
    "BAFTA (W)",
    "S",
    8,
    "2027-02-21",
    "upcoming",
    "target",
    { uk: true, cats: ALL },
  ),
  B(
    "pga_w",
    "Producers Guild — winner",
    "PGA (W)",
    "S",
    10,
    "2027-02-27",
    "upcoming",
    "industry",
    { cats: ["pic", "anim", "doc"] },
  ),
  B(
    "sag_w",
    "Actor Awards (SAG) — winners",
    "Actor Awards (W)",
    "S",
    9,
    "2027-02-28",
    "upcoming",
    "target",
    { cats: ACTING },
  ),
  B(
    "spirit_w",
    "Independent Spirit — winners",
    "Spirit (W)",
    "B",
    2,
    "2027-03-06",
    "upcoming",
    "honors",
    {
      cats: [
        "pic",
        "dir",
        "act",
        "actr",
        "sact",
        "sactr",
        "oscr",
        "intl",
        "doc",
      ],
    },
  ),
  B(
    "oscar_w",
    "Academy Awards — winners",
    "Oscars (W)",
    "S",
    0,
    "2027-03-14",
    "upcoming",
    "target",
    { cats: ALL },
  ),
];
export const bodyById: Record<string, Body> = Object.fromEntries(
  BODIES.map((b) => [b.id, b]),
);

export type RType = "win" | "nom" | "runner" | "list";
export interface Result {
  body: string;
  cat: Cat | string;
  type: RType;
  film: string;
  person?: string;
  note?: string;
}

const out: Result[] = [];
const r = (
  body: string,
  cat: string,
  type: RType,
  film: string,
  person?: string,
  note?: string,
) => out.push({ body, cat, type, film, person, note });
const noms = (body: string, cat: string, list: [string, string?][]) =>
  list.forEach(([f, p]) => r(body, cat, "nom", f, p));
const wins = (body: string, cat: string, list: [string, string?][]) =>
  list.forEach(([f, p]) => r(body, cat, "win", f, p));

// ---- Festivals
r(
  "sundance",
  "pic",
  "win",
  "josephine",
  undefined,
  "U.S. Grand Jury Prize + Audience Award (Dramatic)",
);
r(
  "sundance",
  "intl",
  "win",
  "shamemoney",
  undefined,
  "World Cinema Grand Jury Prize: Dramatic",
);
r(
  "sundance",
  "doc",
  "win",
  "tohold",
  undefined,
  "World Cinema Grand Jury Prize: Documentary",
);
r(
  "sundance",
  "doc",
  "win",
  "nuisancebear",
  undefined,
  "U.S. Grand Jury Prize: Documentary",
);
r("berlin", "pic", "win", "yellow", undefined, "Golden Bear");
r(
  "berlin",
  "pic",
  "runner",
  "salvation",
  undefined,
  "Silver Bear Grand Jury Prize",
);
r("berlin", "pic", "runner", "queen", undefined, "Silver Bear Jury Prize");
r(
  "berlin",
  "actr",
  "win",
  "rose",
  "Sandra Hüller",
  "Silver Bear, Leading Performance",
);
r(
  "berlin",
  "sactr",
  "win",
  "queen",
  "Anna Calder-Marshall",
  "Silver Bear, Supporting Performance (shared)",
);
r(
  "berlin",
  "sact",
  "win",
  "queen",
  "Tom Courtenay",
  "Silver Bear, Supporting Performance (shared)",
);
r("berlin", "dir", "win", "billevans", "Grant Gee", "Silver Bear, Director");
r("cannes", "pic", "win", "fjord", undefined, "Palme d'Or");
r("cannes", "pic", "runner", "minotaur", undefined, "Grand Prix");
r("cannes", "pic", "runner", "dreamed", undefined, "Jury Prize");
r(
  "cannes",
  "dir",
  "win",
  "bola",
  "Javier Calvo & Javier Ambrossi",
  "Best Director (shared)",
);
r(
  "cannes",
  "dir",
  "win",
  "fatherland",
  "Paweł Pawlikowski",
  "Best Director (shared)",
);
r("cannes", "actr", "win", "sudden", "Virginie Efira", "Best Actress (shared)");
r(
  "cannes",
  "sactr",
  "win",
  "sudden",
  "Tao Okamoto",
  "Best Actress (shared) — campaigning supporting",
);
r(
  "cannes",
  "act",
  "win",
  "coward",
  "Emmanuel Macchia & Valentin Campagne",
  "Best Actor (shared)",
);
r("cannes", "intl", "win", "benimana", undefined, "Caméra d'Or");
r("venice", "pic", "win", "womanunknown", undefined, "Golden Lion");
r(
  "venice",
  "pic",
  "runner",
  "possible",
  undefined,
  "Silver Lion Grand Jury Prize",
);
r("venice", "doc", "win", "naza", undefined, "Special Jury Prize");
r("venice", "dir", "win", "dau", "Ilya Khrzhanovsky", "Silver Lion, Director");
r("venice", "act", "win", "whn", "John Malkovich", "Volpi Cup, Best Actor");
r(
  "venice",
  "actr",
  "win",
  "womanunknown",
  "Mathilde Arcel",
  "Volpi Cup, Best Actress",
);
r("tiff", "pic", "win", "bola", undefined, "People's Choice Award");
r(
  "tiff",
  "pic",
  "runner",
  "iplay",
  undefined,
  "People's Choice, 1st runner-up",
);
r(
  "tiff",
  "pic",
  "runner",
  "beingheumann",
  undefined,
  "People's Choice, 2nd runner-up",
);
r(
  "tiff",
  "pic",
  "runner",
  "elsinore",
  undefined,
  "International People's Choice Award",
);
r("tiff", "doc", "win", "darlene", undefined, "People's Choice Documentary");

// ---- Gotham (Nov 30)
r("gotham", "pic", "win", "invite", undefined, "Best Feature");
r("gotham", "pic", "runner", "bola", undefined, "Audience Award");
wins("gotham", "dir", [
  ["minotaur", "Andrey Zvyagintsev"],
  ["camp", "Jane Schoenbrun"],
]);
r("gotham", "act", "win", "whn", "John Malkovich", "Lead Performance (shared)");
r(
  "gotham",
  "actr",
  "win",
  "debut",
  "Julianne Moore",
  "Lead Performance (shared)",
);
r(
  "gotham",
  "sactr",
  "win",
  "invite",
  "Penélope Cruz",
  "Supporting Performance (shared)",
);
r(
  "gotham",
  "sact",
  "win",
  "queen",
  "Tom Courtenay",
  "Supporting Performance (shared)",
);
wins("gotham", "scr", [["clarissa"], ["possible"]]);
wins("gotham", "intl", [["benimana"], ["possible"]]);
r("gotham", "doc", "win", "foxpink");

// ---- NYFCC (Dec 1)
r("nyfcc", "pic", "win", "ycse");
r("nyfcc", "dir", "win", "paper", "James Gray");
r("nyfcc", "act", "win", "pickpocket", "John Turturro");
r("nyfcc", "actr", "win", "possible", "Jeon Do-yeon");
r("nyfcc", "sact", "win", "tony", "Antonio Banderas");
r("nyfcc", "sactr", "win", "mouse", "Sophie Okonedo");
r("nyfcc", "scr", "win", "possible");
r("nyfcc", "intl", "win", "sudden");
r("nyfcc", "doc", "win", "harlem");
r("nyfcc", "anim", "win", "coyote");

// ---- NBR (Dec 2)
r("nbr", "pic", "win", "phm");
r("nbr", "dir", "win", "phm", "Phil Lord & Christopher Miller");
r("nbr", "act", "win", "whn", "John Malkovich");
r("nbr", "actr", "win", "rose", "Sandra Hüller");
r("nbr", "sact", "win", "whn", "Steve Buscemi");
r("nbr", "sactr", "win", "paper", "Scarlett Johansson");
r("nbr", "oscr", "win", "whn");
r("nbr", "ascr", "win", "phm");
r("nbr", "anim", "win", "wildwood");
r("nbr", "intl", "win", "minotaur");
r("nbr", "doc", "win", "harlem");
[
  "clubkid",
  "cliff",
  "heartbeast",
  "iplay",
  "odyssey",
  "paper",
  "tlc",
  "whn",
  "ycse",
].forEach((f) => r("nbr", "pic", "list", f, undefined, "Top Films"));
["dreamed", "everytime", "gradiva", "possible", "rose"].forEach((f) =>
  r("nbr", "intl", "list", f, undefined, "Top 5 International"),
);
["amdoctor", "oneinmillion", "rehearsals"].forEach((f) =>
  r("nbr", "doc", "list", f, undefined, "Top 5 Documentaries"),
);

// ---- Spirit noms (Dec 2)
noms("spirit", "pic", [
  ["clubkid"],
  ["invite"],
  ["josephine"],
  ["queen"],
  ["ymymym"],
]);
noms("spirit", "dir", [
  ["josephine", "Beth de Araújo"],
  ["queen", "Lance Hammer"],
  ["camp", "Jane Schoenbrun"],
  ["ymymym", "Bassam Tariq"],
  ["invite", "Olivia Wilde"],
]);
noms("spirit", "act", [
  ["ymymym", "Mahershala Ali"],
  ["latefame", "Willem Dafoe"],
  ["unioncounty", "Will Poulter"],
  ["pickpocket", "John Turturro"],
]);
noms("spirit", "actr", [
  ["queen", "Juliette Binoche"],
  ["bedford", "Moon Choi"],
  ["mistygreen", "Rosalind Eleazar"],
  ["debut", "Julianne Moore"],
  ["obsession", "Inde Navarrette"],
  ["huntress", "Adriana Paz"],
]);
noms("spirit", "sactr", [
  ["atonement", "Hiam Abbass"],
  ["ifigo", "Danielle Brooks"],
  ["queen", "Anna Calder-Marshall"],
  ["invite", "Penélope Cruz"],
  ["mouse", "Sophie Okonedo"],
]);
noms("spirit", "sact", [
  ["bluefilm", "Reed Birney"],
  ["ymymym", "John Cho"],
  ["queen", "Tom Courtenay"],
  ["primetime", "Skyler Gisondo"],
  ["josephine", "Channing Tatum"],
]);
noms("spirit", "scr", [
  ["josephine"],
  ["debut"],
  ["wicker"],
  ["queen"],
  ["mouse"],
]);
noms("spirit", "doc", [
  ["naza"],
  ["harlem"],
  ["runasimi"],
  ["tohold"],
  ["ycse"],
]);
noms("spirit", "intl", [
  ["sudden"],
  ["clarissa"],
  ["everytime"],
  ["fjord"],
  ["tlc"],
]);

// ---- AFI (Dec 3)
[
  "odyssey",
  "dune3",
  "whn",
  "cliff",
  "obsession",
  "phm",
  "elsinore",
  "iplay",
  "invite",
  "disclosure",
].forEach((f) => r("afi", "pic", "list", f, undefined, "AFI Top 10"));
["bola", "ycse"].forEach((f) =>
  r("afi", "pic", "list", f, undefined, "AFI Special Award"),
);

// ---- Critics Choice noms (Dec 4)
noms("cca", "pic", [
  ["dune3"],
  ["elsinore"],
  ["iplay"],
  ["invite"],
  ["bola"],
  ["odyssey"],
  ["possible"],
  ["phm"],
  ["whn"],
  ["ycse"],
]);
noms("cca", "dir", [
  ["bola", "Javier Calvo & Javier Ambrossi"],
  ["ycse", "Nathan Fielder & Lance Oppenheim"],
  ["whn", "Martin McDonagh"],
  ["odyssey", "Christopher Nolan"],
  ["dune3", "Denis Villeneuve"],
  ["invite", "Olivia Wilde"],
]);
noms("cca", "act", [
  ["odyssey", "Matt Damon"],
  ["phm", "Ryan Gosling"],
  ["iplay", "Anthony Ippolito"],
  ["whn", "John Malkovich"],
  ["elsinore", "Andrew Scott"],
  ["pickpocket", "John Turturro"],
]);
noms("cca", "actr", [
  ["disclosure", "Emily Blunt"],
  ["rose", "Sandra Hüller"],
  ["possible", "Jeon Do-yeon"],
  ["debut", "Julianne Moore"],
  ["obsession", "Inde Navarrette"],
]);
noms("cca", "sact", [
  ["artificial", "Andrew Garfield"],
  ["debut", "Paul Giamatti"],
  ["bola", "Guitarricadelafuente"],
  ["odyssey", "John Leguizamo"],
  ["odyssey", "Robert Pattinson"],
  ["whn", "Sam Rockwell"],
]);
noms("cca", "sactr", [
  ["invite", "Penélope Cruz"],
  ["odyssey", "Anne Hathaway"],
  ["odyssey", "Samantha Morton"],
  ["sudden", "Tao Okamoto"],
  ["mouse", "Sophie Okonedo"],
  ["ycse", "Amanda Seyfried"],
]);
noms("cca", "oscr", [
  ["obsession"],
  ["debut"],
  ["clubkid"],
  ["iplay"],
  ["whn"],
  ["artificial"],
]);
noms("cca", "ascr", [
  ["bola"],
  ["phm"],
  ["sudden"],
  ["invite"],
  ["odyssey"],
  ["dune3"],
]);
noms("cca", "anim", [
  ["coyote"],
  ["hoppers"],
  ["raygunn"],
  ["tangles"],
  ["toystory5"],
  ["wildwood"],
]);
noms("cca", "intl", [
  ["sudden"],
  ["fatherland"],
  ["fjord"],
  ["bola"],
  ["minotaur"],
  ["possible"],
]);

// ---- LAFCA (Dec 6)
r("lafca", "pic", "win", "possible");
r("lafca", "pic", "runner", "ycse");
r("lafca", "dir", "win", "sudden", "Ryusuke Hamaguchi");
r("lafca", "dir", "runner", "possible", "Lee Chang-dong");
r("lafca", "actr", "win", "possible", "Jeon Do-yeon");
r("lafca", "act", "win", "elsinore", "Andrew Scott");
r("lafca", "actr", "runner", "sudden", "Virginie Efira");
r("lafca", "actr", "runner", "debut", "Julianne Moore");
r("lafca", "sactr", "win", "sudden", "Tao Okamoto");
r("lafca", "sactr", "win", "mouse", "Sophie Okonedo");
r("lafca", "sactr", "runner", "odyssey", "Samantha Morton");
r("lafca", "sactr", "runner", "ycse", "Amanda Seyfried");
r("lafca", "scr", "win", "possible");
r("lafca", "scr", "runner", "sudden");
r("lafca", "doc", "win", "ycse");
r("lafca", "doc", "runner", "harlem");
r("lafca", "anim", "win", "ironboy");
r("lafca", "anim", "runner", "wildwood");
r("lafca", "intl", "win", "gradiva");
r("lafca", "intl", "runner", "sudden");

// ---- WAFCA (Dec 6)
r("wafca", "pic", "win", "odyssey");
noms("wafca", "pic", [["debut"], ["invite"], ["phm"], ["ycse"], ["ymymym"]]);
r("wafca", "dir", "win", "odyssey", "Christopher Nolan");
noms("wafca", "dir", [
  ["ycse", "Nathan Fielder & Lance Oppenheim"],
  ["phm", "Phil Lord & Christopher Miller"],
  ["whn", "Martin McDonagh"],
  ["invite", "Olivia Wilde"],
]);
r("wafca", "act", "win", "elsinore", "Andrew Scott");
noms("wafca", "act", [
  ["ymymym", "Mahershala Ali"],
  ["odyssey", "Matt Damon"],
  ["phm", "Ryan Gosling"],
  ["whn", "John Malkovich"],
]);
r("wafca", "actr", "win", "debut", "Julianne Moore");
noms("wafca", "actr", [
  ["wicker", "Olivia Colman"],
  ["mistygreen", "Rosalind Eleazar"],
  ["obsession", "Inde Navarrette"],
  ["invite", "Olivia Wilde"],
]);
r("wafca", "sact", "win", "odyssey", "John Leguizamo");
noms("wafca", "sact", [
  ["paper", "Adam Driver"],
  ["artificial", "Andrew Garfield"],
  ["debut", "Paul Giamatti"],
  ["whn", "Sam Rockwell"],
]);
r("wafca", "sactr", "win", "ycse", "Amanda Seyfried");
noms("wafca", "sactr", [
  ["invite", "Penélope Cruz"],
  ["odyssey", "Anne Hathaway"],
  ["phm", "Sandra Hüller"],
  ["odyssey", "Samantha Morton"],
]);
r("wafca", "oscr", "win", "debut");
r("wafca", "ascr", "win", "phm");
r("wafca", "anim", "win", "wildwood");
r("wafca", "doc", "win", "ycse");
r("wafca", "intl", "win", "sudden");

// ---- BIFA (Dec 6)
r(
  "bifa",
  "pic",
  "win",
  "buildings",
  undefined,
  "Best British Independent Film (5 wins incl. Director)",
);
noms("bifa", "pic", [["elsinore"], ["queen"], ["tlc"]]);
noms("bifa", "intl", [
  ["sudden"],
  ["clubkid"],
  ["bola"],
  ["gradiva"],
  ["possible"],
]);

// ---- Golden Globe nominations (Dec 7) — stored with GG category ids
noms("gg", "pic_d", [
  ["sudden"],
  ["clubkid"],
  ["fjord"],
  ["bola"],
  ["odyssey"],
  ["possible"],
]);
noms("gg", "pic_mc", [
  ["debut"],
  ["iplay"],
  ["invite"],
  ["obsession"],
  ["phm"],
  ["whn"],
]);
noms("gg", "anim", [
  ["coyote"],
  ["ironboy"],
  ["raygunn"],
  ["tangles"],
  ["toystory5"],
  ["wildwood"],
]);
noms("gg", "intl", [
  ["sudden"],
  ["fatherland"],
  ["fjord"],
  ["bola"],
  ["minotaur"],
  ["possible"],
]);
noms("gg", "act_d", [
  ["odyssey", "Matt Damon"],
  ["behemoth", "Pedro Pascal"],
  ["primetime", "Robert Pattinson"],
  ["elsinore", "Andrew Scott"],
  ["fjord", "Sebastian Stan"],
  ["pickpocket", "John Turturro"],
]);
noms("gg", "actr_d", [
  ["disclosure", "Emily Blunt"],
  ["possible", "Jeon Do-yeon"],
  ["sudden", "Virginie Efira"],
  ["rose", "Sandra Hüller"],
  ["fjord", "Renate Reinsve"],
  ["gentle", "Léa Seydoux"],
]);
noms("gg", "act_mc", [
  ["artificial", "Yura Borisov"],
  ["digger", "Tom Cruise"],
  ["phm", "Ryan Gosling"],
  ["iplay", "Anthony Ippolito"],
  ["whn", "John Malkovich"],
  ["invite", "Seth Rogen"],
]);
noms("gg", "actr_mc", [
  ["wicker", "Olivia Colman"],
  ["camp", "Hannah Einbinder"],
  ["debut", "Julianne Moore"],
  ["obsession", "Inde Navarrette"],
  ["invite", "Olivia Wilde"],
  ["drama", "Zendaya"],
]);
noms("gg", "sact", [
  ["artificial", "Andrew Garfield"],
  ["debut", "Paul Giamatti"],
  ["bola", "Guitarricadelafuente"],
  ["odyssey", "John Leguizamo"],
  ["invite", "Edward Norton"],
  ["whn", "Sam Rockwell"],
]);
noms("gg", "sactr", [
  ["invite", "Penélope Cruz"],
  ["odyssey", "Anne Hathaway"],
  ["fatherland", "Sandra Hüller"],
  ["odyssey", "Samantha Morton"],
  ["tlc", "Kate O'Flynn"],
  ["sudden", "Tao Okamoto"],
]);
noms("gg", "dir", [
  ["bola", "Javier Calvo & Javier Ambrossi"],
  ["debut", "Jesse Eisenberg"],
  ["digger", "Alejandro G. Iñárritu"],
  ["whn", "Martin McDonagh"],
  ["odyssey", "Christopher Nolan"],
  ["invite", "Olivia Wilde"],
]);
noms("gg", "scr", [
  ["bola"],
  ["possible"],
  ["debut"],
  ["sudden"],
  ["invite"],
  ["whn"],
]);

// ---- Chicago (Dec 10)
r("cfca", "pic", "win", "ycse");
r("cfca", "dir", "win", "ycse", "Nathan Fielder & Lance Oppenheim");
r("cfca", "act", "win", "whn", "John Malkovich");
r("cfca", "actr", "win", "debut", "Julianne Moore");
r("cfca", "sact", "win", "debut", "Paul Giamatti");
r("cfca", "sactr", "win", "mouse", "Sophie Okonedo");
r("cfca", "ascr", "win", "invite");
r("cfca", "oscr", "win", "mouse");
r("cfca", "intl", "win", "possible");
r("cfca", "doc", "win", "ycse");
r("cfca", "anim", "win", "wildwood");

// ---- Oscar shortlists (Dec 15)
export const OSCAR_SHORTLIST: Record<string, string[]> = {
  intl: [
    "adultsup",
    "sudden",
    "benimana",
    "coward",
    "dreamed",
    "fatherland",
    "filipinana",
    "fjord",
    "bola",
    "minotaur",
    "middleeast",
    "possible",
    "rehearsals",
    "rose",
    "womanunknown",
  ],
  doc: [
    "amdoctor",
    "askejean",
    "bend",
    "birdswar",
    "fourteenth",
    "foxpink",
    "musk",
    "naza",
    "harlem",
    "oneinmillion",
    "rehearsals",
    "remake",
    "stealstory",
    "tohold",
    "ycse",
  ],
};
OSCAR_SHORTLIST.intl.forEach((f) =>
  r("oscars_sl", "intl", "list", f, undefined, "Oscar shortlist"),
);
OSCAR_SHORTLIST.doc.forEach((f) =>
  r("oscars_sl", "doc", "list", f, undefined, "Oscar shortlist"),
);

// ---- London Critics' Circle nominations
noms("london", "pic", [
  ["sudden"],
  ["elsinore"],
  ["fatherland"],
  ["buildings"],
  ["invite"],
  ["odyssey"],
  ["possible"],
  ["camp"],
  ["whn"],
  ["ycse"],
]);
noms("london", "dir", [
  ["sudden", "Ryusuke Hamaguchi"],
  ["invite", "Olivia Wilde"],
  ["odyssey", "Christopher Nolan"],
  ["possible", "Lee Chang-dong"],
  ["ycse", "Nathan Fielder & Lance Oppenheim"],
]);
noms("london", "act", [
  ["ymymym", "Mahershala Ali"],
  ["odyssey", "Matt Damon"],
  ["whn", "John Malkovich"],
  ["primetime", "Robert Pattinson"],
  ["elsinore", "Andrew Scott"],
]);
noms("london", "actr", [
  ["sudden", "Virginie Efira"],
  ["fatherland", "Sandra Hüller"],
  ["possible", "Jeon Do-yeon"],
  ["debut", "Julianne Moore"],
  ["obsession", "Inde Navarrette"],
  ["invite", "Olivia Wilde"],
]);
noms("london", "sact", [
  ["queen", "Tom Courtenay"],
  ["debut", "Paul Giamatti"],
  ["primetime", "Skyler Gisondo"],
  ["odyssey", "John Leguizamo"],
  ["invite", "Edward Norton"],
]);
noms("london", "sactr", [
  ["camp", "Gillian Anderson"],
  ["queen", "Anna Calder-Marshall"],
  ["invite", "Penélope Cruz"],
  ["odyssey", "Samantha Morton"],
  ["ycse", "Amanda Seyfried"],
]);
noms("london", "scr", [
  ["sudden"],
  ["invite"],
  ["possible"],
  ["camp"],
  ["whn"],
]);
noms("london", "intl", [
  ["sudden"],
  ["bola"],
  ["fatherland"],
  ["minotaur"],
  ["possible"],
]);
noms("london", "doc", [["musk"], ["naza"], ["harlem"], ["ycse"]]);

// ---- Regional critics (AwardsWatch tally, 2+ win contenders only)
const T = (
  cat: string,
  film: string,
  person: string | undefined,
  codes: string,
) =>
  codes.split(" ").forEach((c) => r(c.toLowerCase(), cat, "win", film, person));
T(
  "pic",
  "ycse",
  undefined,
  "AFCA BSFC KCFCC NYFCO PCC SDFCS SFBAFCC SFCS TFCA",
);
T("pic", "odyssey", undefined, "AFCC DFWFCA LVFCS MMCG SEFCA");
T(
  "dir",
  "odyssey",
  "Christopher Nolan",
  "AFCA AFCC DFWFCA KCFCC LVFCS MMCG NYFCO PCC SEFCA SFBAFCC SFCS",
);
T("dir", "ycse", "Nathan Fielder & Lance Oppenheim", "TFCA");
T("dir", "sudden", "Ryusuke Hamaguchi", "FFCC");
T(
  "act",
  "whn",
  "John Malkovich",
  "AFCA AFCC DFWFCA KCFCC LVFCS MMCG PCC SEFCA SFCS TFCA",
);
T("act", "elsinore", "Andrew Scott", "BSFC SDFCS SFBAFCC TFCA");
T(
  "actr",
  "debut",
  "Julianne Moore",
  "AFCA AFCC DFWFCA LVFCS MMCG PCC SEFCA SFBAFCC SFCS",
);
T("actr", "possible", "Jeon Do-yeon", "NYFCO");
T("sact", "artificial", "Andrew Garfield", "AFCA AFCC NYFCO SFCS");
T("sact", "debut", "Paul Giamatti", "DFWFCA MMCG SEFCA SFBAFCC");
T("sact", "odyssey", "John Leguizamo", "KCFCC LVFCS PCC");
T("sactr", "ycse", "Amanda Seyfried", "AFCC FFCC MMCG SEFCA TFCA");
T("sactr", "odyssey", "Samantha Morton", "BSFC NYFCO PCC SDFCS SFCS");
T("sactr", "mouse", "Sophie Okonedo", "AFCA SFBAFCC");
T("oscr", "whn", undefined, "AFCA AFCC LVFCS SDFCS SEFCA");
T("oscr", "debut", undefined, "TFCA");
T("ascr", "odyssey", undefined, "AFCA AFCC SDFCS SEFCA");
T("ascr", "invite", undefined, "LVFCS TFCA");
T("ascr", "sudden", undefined, "BSFC FFCC");
T("scr", "possible", undefined, "NYFCO");
T("scr", "whn", undefined, "DFWFCA PCC SFCS");
T("intl", "sudden", undefined, "AFCA DFWFCA SFBAFCC SFCS");
T("intl", "possible", undefined, "AAFCA AFCC BSFC FFCC NYFCO");
T("intl", "bola", undefined, "LVFCS PCC SDFCS SEFCA");
T("intl", "minotaur", undefined, "TFCA");
T(
  "doc",
  "ycse",
  undefined,
  "AFCA AFCC BSFC DFWFCA KCFCC LVFCS NYFCO PCC SDFCS SEFCA SFBAFCC SFCS",
);
T(
  "anim",
  "wildwood",
  undefined,
  "AFCA AFCC BSFC DFWFCA FFCC KCFCC LVFCS NYFCO PCC SDFCS SEFCA SFCS",
);
T("anim", "coyote", undefined, "MMCG SFBAFCC");

export const RESULTS: Result[] = out;

// Festival recap text
export const FESTIVALS = [
  {
    id: "sundance",
    name: "Sundance",
    when: "Jan 22–Feb 1, 2026",
    top: "Josephine",
    topFilm: "josephine",
    blurb:
      "Beth de Araújo's Josephine took both the U.S. Dramatic Grand Jury Prize and the Audience Award. The Invite premiered here and went on to win the Gotham for Best Feature.",
  },
  {
    id: "berlin",
    name: "Berlinale",
    when: "Feb 12–22, 2026",
    top: "Yellow Letters",
    topFilm: "yellow",
    blurb:
      "İlker Çatak's Yellow Letters won the Golden Bear. Queen at Sea won the Jury Prize and both supporting-performance bears, and Sandra Hüller won lead performance for Rose.",
  },
  {
    id: "cannes",
    name: "Cannes",
    when: "May 12–23, 2026",
    top: "Fjord",
    topFilm: "fjord",
    blurb:
      "Cristian Mungiu's Fjord won the Palme d'Or, Neon's seventh in a row. Minotaur took the Grand Prix, La Bola Negra and Fatherland shared Best Director, and All of a Sudden's two leads shared Best Actress.",
  },
  {
    id: "venice",
    name: "Venice",
    when: "Sep 2–12, 2026",
    top: "Woman Unknown",
    topFilm: "womanunknown",
    blurb:
      "May el-Toukhy's Woman Unknown won the Golden Lion. Possible Love took the Grand Jury Prize, and John Malkovich won the Volpi Cup for Wild Horse Nine, which launched his critics' sweep.",
  },
  {
    id: "tiff",
    name: "TIFF",
    when: "Sep 10–20, 2026",
    top: "La Bola Negra",
    topFilm: "bola",
    blurb:
      "La Bola Negra won the People's Choice Award, with I Play Rocky and Being Heumann as runners-up. Elsinore won the International People's Choice Award.",
  },
  {
    id: "nyff",
    name: "NYFF / Telluride",
    when: "Aug–Oct 2026",
    top: "No juried prizes",
    topFilm: "",
    blurb:
      "These are non-competitive showcases. NYFF spotlighted Club Kid and Fjord on their way into the season.",
  },
];

export const UPCOMING_EXTRA = [
  { date: "2026-12-21", label: "Make-Up Artists & Hair Stylists nominations" },
  { date: "2027-01-07", label: "BAFTA longlists" },
  { date: "2027-01-11", label: "Oscar nomination voting opens" },
  { date: "2027-01-14", label: "ACE Eddie nominations" },
];
