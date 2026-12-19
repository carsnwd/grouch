// Awards season 2026–27 dataset. Results researched as of Dec 19, 2026.
import type { Cat } from "@grouch/core";
import { services } from "./di/services";
export type { Body, Cat, Film, Status, Tier } from "@grouch/core";

// Compatibility exports for tabs and scoring code that have not migrated to DI.
const { catalog } = services;
export const CATS = catalog.categories;
export const FILMS = catalog.films;
export const BODIES = catalog.bodies;
export const TIERS = catalog.tiers;
export const FESTIVALS = catalog.festivals;
export const catLabel = (id: string) => catalog.categoryLabel(id);
export const filmById = Object.fromEntries(
  FILMS.map((film) => [film.id, film]),
);
export const bodyById = Object.fromEntries(
  BODIES.map((body) => [body.id, body]),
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

export const UPCOMING_EXTRA = [
  { date: "2026-12-21", label: "Make-Up Artists & Hair Stylists nominations" },
  { date: "2027-01-07", label: "BAFTA longlists" },
  { date: "2027-01-11", label: "Oscar nomination voting opens" },
  { date: "2027-01-14", label: "ACE Eddie nominations" },
];
