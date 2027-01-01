import type { Category } from "../catalog";
import {
  baseCategoryIdSchema,
  type Cat,
  legacyBaseCategoryId,
  legacyBodyId,
  legacyCategoryId,
  toEventId,
} from "../data";
import type { BodyId, CategoryId, EventId } from "../data";

export type TargetId =
  "oscars" | "gg" | "bafta" | "sag" | "cca" | "dga" | "pga" | "wga";
export interface TargetCat {
  readonly id: CategoryId;
  readonly label: string;
  readonly base: Cat & CategoryId;
  readonly slots: number;
  readonly fixedFrom?: EventId;
}
export interface Target {
  readonly id: TargetId;
  readonly name: string;
  readonly shortName: string;
  readonly date: string;
  readonly nomEvent?: EventId;
  readonly winEvent: EventId;
  readonly own: readonly BodyId[];
  readonly cats: readonly TargetCat[];
}

interface RawCat {
  id: string;
  label: string;
  base: Cat;
  slots: number;
  fixedFrom?: EventId;
}

const tc = (raw: RawCat): TargetCat => ({
  id: legacyCategoryId(raw.id),
  label: raw.label,
  base: legacyBaseCategoryId(raw.base),
  slots: raw.slots,
  ...(raw.fixedFrom !== undefined ? { fixedFrom: raw.fixedFrom } : {}),
});

const baftaSlots: Partial<Record<string, number>> = {
  pic: 5,
  dir: 6,
  act: 6,
  actr: 6,
  sact: 6,
  sactr: 6,
  oscr: 5,
  ascr: 5,
  intl: 5,
  anim: 4,
  doc: 5,
};

/** Prediction categories for film awards (Oscars, BAFTA): independent of the
 *  category lists the bodies' events happen to announce. */
const FILM_TARGET_CATS = [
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
] as const satisfies readonly Cat[];

const GG = "gg";
const GG_NOMS = toEventId(legacyBodyId(GG), "nominations");
const GG_CATS: readonly RawCat[] = [
  {
    id: "pic_d",
    label: "Picture — Drama",
    base: "pic",
    slots: 6,
    fixedFrom: GG_NOMS,
  },
  {
    id: "pic_mc",
    label: "Picture — Musical/Comedy",
    base: "pic",
    slots: 6,
    fixedFrom: GG_NOMS,
  },
  { id: "dir", label: "Director", base: "dir", slots: 6, fixedFrom: GG_NOMS },
  {
    id: "act_d",
    label: "Actor — Drama",
    base: "act",
    slots: 6,
    fixedFrom: GG_NOMS,
  },
  {
    id: "actr_d",
    label: "Actress — Drama",
    base: "actr",
    slots: 6,
    fixedFrom: GG_NOMS,
  },
  {
    id: "act_mc",
    label: "Actor — Musical/Comedy",
    base: "act",
    slots: 6,
    fixedFrom: GG_NOMS,
  },
  {
    id: "actr_mc",
    label: "Actress — Musical/Comedy",
    base: "actr",
    slots: 6,
    fixedFrom: GG_NOMS,
  },
  {
    id: "sact",
    label: "Supporting Actor",
    base: "sact",
    slots: 6,
    fixedFrom: GG_NOMS,
  },
  {
    id: "sactr",
    label: "Supporting Actress",
    base: "sactr",
    slots: 6,
    fixedFrom: GG_NOMS,
  },
  {
    id: "scr",
    label: "Screenplay",
    base: "oscr",
    slots: 6,
    fixedFrom: GG_NOMS,
  },
  {
    id: "intl",
    label: "Non-English Language",
    base: "intl",
    slots: 6,
    fixedFrom: GG_NOMS,
  },
  {
    id: "anim",
    label: "Animated",
    base: "anim",
    slots: 6,
    fixedFrom: GG_NOMS,
  },
];

const SAG_CATS: readonly RawCat[] = [
  { id: "act", label: "Male Actor in a Leading Role", base: "act", slots: 5 },
  {
    id: "actr",
    label: "Female Actor in a Leading Role",
    base: "actr",
    slots: 5,
  },
  {
    id: "sact",
    label: "Male Actor in a Supporting Role",
    base: "sact",
    slots: 5,
  },
  {
    id: "sactr",
    label: "Female Actor in a Supporting Role",
    base: "sactr",
    slots: 5,
  },
  { id: "cast", label: "Cast in a Motion Picture", base: "cast", slots: 5 },
];

const event = (body: string, kind: "nominations" | "winners"): EventId =>
  toEventId(legacyBodyId(body), kind);
const own = (...ids: string[]): BodyId[] => ids.map(legacyBodyId);

/** Build the prediction targets and modeled categories independently of the
 *  categories listed by each event. */
export function buildTargets(
  categories: readonly Category[],
): readonly Target[] {
  const byId = new Map(categories.map((c) => [c.id, c]));
  const filmCats = (
    ids: readonly Cat[],
    label: (c: Category) => string,
    slots: (c: Category) => number,
    fixedFrom?: EventId,
  ): TargetCat[] => {
    const out: TargetCat[] = [];
    for (const id of ids) {
      const c = byId.get(legacyCategoryId(id));
      const base = baseCategoryIdSchema.safeParse(c?.base ?? id);
      if (c === undefined || !base.success) continue;
      out.push({
        id: c.id,
        label: label(c),
        base: base.data,
        slots: slots(c),
        ...(fixedFrom === undefined ? {} : { fixedFrom }),
      });
    }
    return out;
  };
  const oscarCats = filmCats(
    FILM_TARGET_CATS,
    (c) => c.label,
    (c) => (c.id === "pic" ? 10 : 5),
  );
  const baftaCats = filmCats(
    FILM_TARGET_CATS,
    (c) => (c.id === "intl" ? "Film Not in the English Language" : c.label),
    (c) => baftaSlots[c.id] ?? 5,
  );
  const ccaNoms = event("cca", "nominations");
  const ccaCats = filmCats(
    [
      "pic",
      "dir",
      "act",
      "actr",
      "sact",
      "sactr",
      "oscr",
      "ascr",
      "anim",
      "intl",
    ],
    (c) => c.label,
    (c) => (c.id === "pic" ? 10 : c.id === "actr" ? 5 : 6),
    ccaNoms,
  );
  return [
    {
      id: "oscars",
      name: "Academy Awards",
      shortName: "Oscars",
      date: "Noms Jan 21 · Ceremony Mar 14",
      nomEvent: event("oscar", "nominations"),
      winEvent: event("oscar", "winners"),
      own: own("oscar"),
      cats: oscarCats,
    },
    {
      id: "gg",
      name: "Golden Globes",
      shortName: "Globes",
      date: "Ceremony Jan 10",
      nomEvent: GG_NOMS,
      winEvent: event("gg", "winners"),
      own: own("gg"),
      cats: GG_CATS.map(tc),
    },
    {
      id: "bafta",
      name: "BAFTA",
      shortName: "BAFTA",
      date: "Noms Jan 19 · Ceremony Feb 21",
      nomEvent: event("bafta", "nominations"),
      winEvent: event("bafta", "winners"),
      own: own("bafta"),
      cats: baftaCats,
    },
    {
      id: "sag",
      name: "Actor Awards (SAG)",
      shortName: "Actor Awards",
      date: "Noms Jan 6 · Ceremony Feb 28",
      nomEvent: event("sag", "nominations"),
      winEvent: event("sag", "winners"),
      own: own("sag"),
      cats: SAG_CATS.map(tc),
    },
    {
      id: "cca",
      name: "Critics Choice Awards",
      shortName: "CCA",
      date: "Ceremony Jan 3",
      nomEvent: ccaNoms,
      winEvent: event("cca", "winners"),
      own: own("cca"),
      cats: ccaCats,
    },
    {
      id: "dga",
      name: "Directors Guild",
      shortName: "DGA",
      date: "Noms Jan 7 · Ceremony Jan 30",
      nomEvent: event("dga", "nominations"),
      winEvent: event("dga", "winners"),
      own: own("dga"),
      cats: filmCats(
        ["dir"],
        (c) => c.label,
        () => 5,
      ),
    },
    {
      id: "pga",
      name: "Producers Guild",
      shortName: "PGA",
      date: "Noms Jan 8 · Ceremony Feb 27",
      nomEvent: event("pga", "nominations"),
      winEvent: event("pga", "winners"),
      own: own("pga"),
      cats: filmCats(
        ["pic", "anim", "doc"],
        (c) => c.label,
        (c) => (c.id === "pic" ? 10 : 5),
      ),
    },
    {
      id: "wga",
      name: "Writers Guild",
      shortName: "WGA",
      date: "Noms Jan 15 · Ceremony Feb 14 (dates tentative)",
      nomEvent: event("wga", "nominations"),
      winEvent: event("wga", "winners"),
      own: own("wga"),
      cats: filmCats(
        ["oscr", "ascr"],
        (c) => c.label,
        () => 5,
      ),
    },
  ];
}
