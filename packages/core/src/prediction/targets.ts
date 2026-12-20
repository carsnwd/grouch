import type { Body, Category } from "../catalog";
import {
  baseCategoryIdSchema,
  type Cat,
  legacyBaseCategoryId,
  legacyBodyId,
  legacyCategoryId,
} from "../data";
import type { BodyId, CategoryId } from "../data";

export type TargetId = "oscars" | "gg" | "bafta" | "sag";
export interface TargetCat {
  readonly id: CategoryId;
  readonly label: string;
  readonly base: Cat & CategoryId;
  readonly slots: number;
  readonly fixedFrom?: BodyId;
}
export interface Target {
  readonly id: TargetId;
  readonly name: string;
  readonly date: string;
  readonly nomBody?: BodyId;
  readonly winBody: BodyId;
  readonly own: readonly BodyId[];
  readonly cats: readonly TargetCat[];
}

interface RawCat {
  id: string;
  label: string;
  base: Cat;
  slots: number;
  fixedFrom?: string;
}
interface RawTarget {
  id: TargetId;
  name: string;
  date: string;
  nomBody?: string;
  winBody: string;
  own: string[];
  cats: readonly TargetCat[];
}

const tc = (raw: RawCat): TargetCat => ({
  id: legacyCategoryId(raw.id),
  label: raw.label,
  base: legacyBaseCategoryId(raw.base),
  slots: raw.slots,
  ...(raw.fixedFrom !== undefined
    ? { fixedFrom: legacyBodyId(raw.fixedFrom) }
    : {}),
});
const target = (raw: RawTarget): Target => ({
  id: raw.id,
  name: raw.name,
  date: raw.date,
  ...(raw.nomBody !== undefined ? { nomBody: legacyBodyId(raw.nomBody) } : {}),
  winBody: legacyBodyId(raw.winBody),
  own: raw.own.map((id) => legacyBodyId(id)),
  cats: raw.cats,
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

const GG = "gg";
const GG_CATS: readonly RawCat[] = [
  {
    id: "pic_d",
    label: "Picture — Drama",
    base: "pic",
    slots: 6,
    fixedFrom: GG,
  },
  {
    id: "pic_mc",
    label: "Picture — Musical/Comedy",
    base: "pic",
    slots: 6,
    fixedFrom: GG,
  },
  { id: "dir", label: "Director", base: "dir", slots: 6, fixedFrom: GG },
  { id: "act_d", label: "Actor — Drama", base: "act", slots: 6, fixedFrom: GG },
  {
    id: "actr_d",
    label: "Actress — Drama",
    base: "actr",
    slots: 6,
    fixedFrom: GG,
  },
  {
    id: "act_mc",
    label: "Actor — Musical/Comedy",
    base: "act",
    slots: 6,
    fixedFrom: GG,
  },
  {
    id: "actr_mc",
    label: "Actress — Musical/Comedy",
    base: "actr",
    slots: 6,
    fixedFrom: GG,
  },
  {
    id: "sact",
    label: "Supporting Actor",
    base: "sact",
    slots: 6,
    fixedFrom: GG,
  },
  {
    id: "sactr",
    label: "Supporting Actress",
    base: "sactr",
    slots: 6,
    fixedFrom: GG,
  },
  { id: "scr", label: "Screenplay", base: "oscr", slots: 6, fixedFrom: GG },
  {
    id: "intl",
    label: "Non-English Language",
    base: "intl",
    slots: 6,
    fixedFrom: GG,
  },
  { id: "anim", label: "Animated", base: "anim", slots: 6, fixedFrom: GG },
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

/** Build the prediction targets (Oscars, Globes, BAFTA, Actor Awards) from the
 *  catalog's bodies and categories. Oscar/BAFTA categories are the ones the
 *  corresponding bodies award; the registry also holds non-prediction
 *  categories (Globe splits, `scr`, `cast`). Preserves the prototype's order,
 *  dates, slot counts, labels and own-body exclusions. */
export function buildTargets(
  bodies: readonly Body[],
  categories: readonly Category[],
): readonly Target[] {
  const byId = new Map(categories.map((c) => [c.id, c]));
  const awardCats = (
    bodyId: string,
    label: (c: Category) => string,
    slots: (c: Category) => number,
  ): TargetCat[] => {
    const body = bodies.find((b) => (b.id as string) === bodyId);
    const out: TargetCat[] = [];
    for (const id of body?.cats ?? []) {
      const c = byId.get(id);
      const base = baseCategoryIdSchema.safeParse(c?.base ?? id);
      if (c === undefined || !base.success) continue;
      out.push({ id, label: label(c), base: base.data, slots: slots(c) });
    }
    return out;
  };
  const oscarCats = awardCats(
    "oscar_n",
    (c) => c.label,
    (c) => (c.id === "pic" ? 10 : 5),
  );
  const baftaCats = awardCats(
    "bafta_n",
    (c) => (c.id === "intl" ? "Film Not in the English Language" : c.label),
    (c) => baftaSlots[c.id] ?? 5,
  );
  return [
    target({
      id: "oscars",
      name: "Academy Awards",
      date: "Noms Jan 21 · Ceremony Mar 14",
      nomBody: "oscar_n",
      winBody: "oscar_w",
      own: ["oscar_n", "oscar_w"],
      cats: oscarCats,
    }),
    target({
      id: "gg",
      name: "Golden Globes",
      date: "Ceremony Jan 10",
      winBody: "gg_w",
      own: ["gg", "gg_w"],
      cats: GG_CATS.map(tc),
    }),
    target({
      id: "bafta",
      name: "BAFTA",
      date: "Noms Jan 19 · Ceremony Feb 21",
      nomBody: "bafta_n",
      winBody: "bafta_w",
      own: ["bafta_n", "bafta_w"],
      cats: baftaCats,
    }),
    target({
      id: "sag",
      name: "Actor Awards (SAG)",
      date: "Noms Jan 6 · Ceremony Feb 28",
      nomBody: "sag_n",
      winBody: "sag_w",
      own: ["sag_n", "sag_w"],
      cats: SAG_CATS.map(tc),
    }),
  ];
}
