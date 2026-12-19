import {
  BODIES,
  Body,
  Cat,
  filmById,
  Result,
  RESULTS,
  RType,
  OSCAR_SHORTLIST,
  CATS,
} from "./data";

export const TYPE_VALUE: Record<RType, number> = {
  win: 1,
  runner: 0.5,
  nom: 0.35,
  list: 0.4,
};

export type TargetId = "oscars" | "gg" | "bafta" | "sag";
export interface TargetCat {
  id: string;
  label: string;
  base: Cat;
  slots: number;
  fixedFrom?: string;
}
export interface Target {
  id: TargetId;
  name: string;
  date: string;
  nomBody?: string;
  winBody: string;
  own: string[];
  cats: TargetCat[];
}

const oscarCats: TargetCat[] = CATS.map((c) => ({
  id: c.id,
  label: c.label,
  base: c.id,
  slots: c.id === "pic" ? 10 : 5,
}));
const baftaSlots: Partial<Record<Cat, number>> = {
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

export const TARGETS: Target[] = [
  {
    id: "oscars",
    name: "Academy Awards",
    date: "Noms Jan 21 · Ceremony Mar 14",
    nomBody: "oscar_n",
    winBody: "oscar_w",
    own: ["oscar_n", "oscar_w"],
    cats: oscarCats,
  },
  {
    id: "gg",
    name: "Golden Globes",
    date: "Ceremony Jan 10",
    winBody: "gg_w",
    own: ["gg", "gg_w"],
    cats: [
      {
        id: "pic_d",
        label: "Picture — Drama",
        base: "pic",
        slots: 6,
        fixedFrom: "gg",
      },
      {
        id: "pic_mc",
        label: "Picture — Musical/Comedy",
        base: "pic",
        slots: 6,
        fixedFrom: "gg",
      },
      { id: "dir", label: "Director", base: "dir", slots: 6, fixedFrom: "gg" },
      {
        id: "act_d",
        label: "Actor — Drama",
        base: "act",
        slots: 6,
        fixedFrom: "gg",
      },
      {
        id: "actr_d",
        label: "Actress — Drama",
        base: "actr",
        slots: 6,
        fixedFrom: "gg",
      },
      {
        id: "act_mc",
        label: "Actor — Musical/Comedy",
        base: "act",
        slots: 6,
        fixedFrom: "gg",
      },
      {
        id: "actr_mc",
        label: "Actress — Musical/Comedy",
        base: "actr",
        slots: 6,
        fixedFrom: "gg",
      },
      {
        id: "sact",
        label: "Supporting Actor",
        base: "sact",
        slots: 6,
        fixedFrom: "gg",
      },
      {
        id: "sactr",
        label: "Supporting Actress",
        base: "sactr",
        slots: 6,
        fixedFrom: "gg",
      },
      {
        id: "scr",
        label: "Screenplay",
        base: "oscr",
        slots: 6,
        fixedFrom: "gg",
      },
      {
        id: "intl",
        label: "Non-English Language",
        base: "intl",
        slots: 6,
        fixedFrom: "gg",
      },
      {
        id: "anim",
        label: "Animated",
        base: "anim",
        slots: 6,
        fixedFrom: "gg",
      },
    ],
  },
  {
    id: "bafta",
    name: "BAFTA",
    date: "Noms Jan 19 · Ceremony Feb 21",
    nomBody: "bafta_n",
    winBody: "bafta_w",
    own: ["bafta_n", "bafta_w"],
    cats: CATS.map((c) => ({
      id: c.id,
      label: c.id === "intl" ? "Film Not in the English Language" : c.label,
      base: c.id,
      slots: baftaSlots[c.id] ?? 5,
    })),
  },
  {
    id: "sag",
    name: "Actor Awards (SAG)",
    date: "Noms Jan 6 · Ceremony Feb 28",
    nomBody: "sag_n",
    winBody: "sag_w",
    own: ["sag_n", "sag_w"],
    cats: [
      {
        id: "act",
        label: "Male Actor in a Leading Role",
        base: "act",
        slots: 5,
      },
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
    ],
  },
];
export const targetById = Object.fromEntries(
  TARGETS.map((t) => [t.id, t]),
) as Record<TargetId, Target>;

/** Map a result's category to a base Oscar-style category. */
export function baseCat(res: Result): Cat | null {
  const c = res.cat;
  if (c === "scr") return filmById[res.film]?.scr === "a" ? "ascr" : "oscr";
  if (c === "pic_d" || c === "pic_mc") return "pic";
  if (c === "act_d" || c === "act_mc") return "act";
  if (c === "actr_d" || c === "actr_mc") return "actr";
  if (c === "oscr" || c === "ascr")
    return (filmById[res.film]?.scr === "a" ? "ascr" : "oscr") as Cat;
  return c as Cat;
}
export const keyOf = (film: string, person?: string) =>
  `${film}|${person ?? ""}`;
export function labelOf(key: string) {
  const [film, person] = key.split("|");
  const t = filmById[film]?.title ?? film;
  return person ? `${person}` : t;
}
export const filmOfKey = (key: string) => key.split("|")[0];

export interface Settings {
  weights: Record<string, number>;
  nomValue: number;
  crossBlend: boolean;
}
export const defaultSettings = (): Settings => ({
  weights: Object.fromEntries(BODIES.map((b) => [b.id, b.weight])),
  nomValue: TYPE_VALUE.nom,
  crossBlend: true,
});

function boost(
  target: TargetId | null,
  body: Body | undefined,
  film: string,
): number {
  let m = 1;
  if (!body) return m;
  if (target === "bafta") {
    if (body.uk) m *= 1.6;
    if (filmById[film]?.brit) m *= 1.25;
  }
  if (target === "sag" && body.kind === "festival") m *= 0.6;
  if (target === "gg" && body.kind === "festival") m *= 0.8;
  return m;
}

export interface Contender {
  key: string;
  film: string;
  person?: string;
  score: number;
  wins: number;
  noms: number;
  sources: { body: string; type: RType; cat: string; note?: string }[];
}

/** Compute contender scores for a base category, for a given target (excludes the target's own bodies). */
export function scoreCategory(
  cat: Cat,
  results: Result[],
  s: Settings,
  target: TargetId | null,
): Map<string, Contender> {
  const own = target ? targetById[target].own : [];
  const m = new Map<string, Contender>();
  const bodyMap = Object.fromEntries(BODIES.map((b) => [b.id, b]));
  const add = (res: Result, k: string, scale = 1) => {
    if (own.includes(res.body)) return;
    const w = s.weights[res.body] ?? 0;
    const v = res.type === "nom" ? s.nomValue : TYPE_VALUE[res.type];
    let c = m.get(k);
    if (!c) {
      c = {
        key: k,
        film: res.film,
        person: res.person,
        score: 0,
        wins: 0,
        noms: 0,
        sources: [],
      };
      m.set(k, c);
    }
    c.score += w * v * boost(target, bodyMap[res.body], res.film) * scale;
    if (scale === 1) {
      if (res.type === "win") c.wins++;
      else c.noms++;
      c.sources.push({
        body: res.body,
        type: res.type,
        cat: res.cat,
        note: res.note,
      });
    }
  };
  if (cat === "cast") {
    // Ensemble proxy: picture strength + sum of acting recognition of the film
    const pic = scoreCategory("pic", results, s, target);
    const acting = (["act", "actr", "sact", "sactr"] as Cat[]).map((c) =>
      scoreCategory(c, results, s, target),
    );
    const films = new Set<string>();
    acting.forEach((mm) => mm.forEach((c) => films.add(c.film)));
    films.forEach((f) => {
      const p = pic.get(keyOf(f))?.score ?? 0;
      let a = 0,
        n = 0;
      acting.forEach((mm) =>
        mm.forEach((c) => {
          if (c.film === f) {
            a += c.score;
            n++;
          }
        }),
      );
      const score = p * 0.55 + a * 0.3 + n * 0.8;
      m.set(keyOf(f), {
        key: keyOf(f),
        film: f,
        score,
        wins: 0,
        noms: n,
        sources: [],
      });
    });
    return m;
  }
  for (const res of results) {
    if (baseCat(res) !== cat) continue;
    const isPerson = CATS.find((c) => c.id === cat)?.person;
    add(res, keyOf(res.film, isPerson ? res.person : undefined));
  }
  return m;
}

/** Cross-category blending so that strong films lift their director/picture lines. */
function blended(
  cat: Cat,
  results: Result[],
  s: Settings,
  target: TargetId | null,
): Contender[] {
  const base = scoreCategory(cat, results, s, target);
  if (!s.crossBlend || (cat !== "pic" && cat !== "dir"))
    return [...base.values()];
  if (cat === "dir") {
    const pic = scoreCategory("pic", results, s, target);
    base.forEach((c) => {
      c.score += 0.2 * (pic.get(keyOf(c.film))?.score ?? 0);
    });
    return [...base.values()];
  }
  // picture: lift from director, acting and screenplay strength of the same film
  const others = (
    ["dir", "act", "actr", "sact", "sactr", "oscr", "ascr"] as Cat[]
  ).map((c) => scoreCategory(c, results, s, target));
  const perFilm: Record<string, number> = {};
  others.forEach((mm) =>
    mm.forEach((c) => {
      perFilm[c.film] = (perFilm[c.film] ?? 0) + c.score;
    }),
  );
  Object.entries(perFilm).forEach(([f, v]) => {
    const k = keyOf(f);
    if (!base.has(k))
      base.set(k, { key: k, film: f, score: 0, wins: 0, noms: 0, sources: [] });
    base.get(k)!.score += 0.12 * v;
  });
  return [...base.values()];
}

function eligible(target: TargetId, cat: Cat, film: string): boolean {
  const f = filmById[film];
  if (!f) return true;
  if (cat === "intl") {
    if (target === "oscars") return OSCAR_SHORTLIST.intl.includes(film);
    return !!f.intl;
  }
  if (cat === "doc")
    return target === "oscars" ? OSCAR_SHORTLIST.doc.includes(film) : !!f.doc;
  if (cat === "anim") return !!f.anim;
  if (cat === "cast") return !f.doc && !f.anim;
  if (f.anim) return false;
  if (cat === "pic" && f.doc && target !== "oscars") return false;
  return true;
}

export interface Prediction {
  key: string;
  film: string;
  person?: string;
  label: string;
  score: number;
  nomP: number;
  winP: number;
  locked?: "nom" | "win";
  fixed?: boolean;
  sources: Contender["sources"];
}

export function predict(
  targetId: TargetId,
  tc: TargetCat,
  results: Result[],
  s: Settings,
): Prediction[] {
  const target = targetById[targetId];
  let cands = (
    targetId === "gg" && tc.id === "scr"
      ? [
          ...blended("oscr", results, s, targetId),
          ...blended("ascr", results, s, targetId),
        ]
      : blended(tc.base, results, s, targetId)
  ).filter((c) => eligible(targetId, tc.base, c.film));

  // Fixed field (already-announced nominees, e.g. Golden Globes)
  let fixedKeys: string[] | null = null;
  if (tc.fixedFrom) {
    const isPerson = CATS.find((c) => c.id === tc.base)?.person;
    fixedKeys = results
      .filter((r) => r.body === tc.fixedFrom && r.cat === tc.id)
      .map((r) => keyOf(r.film, isPerson ? r.person : undefined));
  }
  // Scenario locks
  const isPerson = CATS.find((c) => c.id === tc.base)?.person;
  const lockNoms = target.nomBody
    ? results
        .filter((r) => r.body === target.nomBody && r.cat === tc.id)
        .map((r) => keyOf(r.film, isPerson ? r.person : undefined))
    : [];
  const lockWin = results
    .filter(
      (r) => r.body === target.winBody && r.cat === tc.id && r.type === "win",
    )
    .map((r) => keyOf(r.film, isPerson ? r.person : undefined))[0];

  const ensure = (k: string) => {
    if (!cands.find((c) => c.key === k)) {
      const [film, person] = k.split("|");
      cands.push({
        key: k,
        film,
        person: person || undefined,
        score: 0,
        wins: 0,
        noms: 0,
        sources: [],
      });
    }
  };
  fixedKeys?.forEach(ensure);
  lockNoms.forEach(ensure);
  if (lockWin) ensure(lockWin);
  if (fixedKeys) cands = cands.filter((c) => fixedKeys!.includes(c.key));

  cands.sort((a, b) => b.score - a.score);
  const N = tc.slots;
  const top = Math.max(cands[0]?.score ?? 1, 0.5);

  // Nomination probabilities
  let nomP: number[];
  if (fixedKeys) nomP = cands.map(() => 1);
  else {
    const n = cands.length;
    const scale = Math.max(0.35, 0.08 * top);
    const locked = new Set(lockNoms);
    if (lockWin) locked.add(lockWin);
    const lockedCount = cands.filter((c) => locked.has(c.key)).length;
    const full = lockNoms.length >= N;
    const want = Math.max(0, Math.min(N, n) - lockedCount);
    const free = cands
      .map((c, i) => (locked.has(c.key) ? -1 : i))
      .filter((i) => i >= 0);
    const sig = (x: number, thr: number) =>
      1 / (1 + Math.exp(-(x - thr) / scale));
    nomP = cands.map(() => 0);
    if (!full && want > 0 && free.length) {
      if (free.length <= want)
        free.forEach(
          (i) =>
            (nomP[i] = Math.min(0.97, 0.55 + 0.45 * (cands[i].score / top))),
        );
      else {
        // find threshold so expected nominees == open slots
        let lo = -50,
          hi = top + 50;
        for (let it = 0; it < 60; it++) {
          const mid = (lo + hi) / 2;
          const sum = free.reduce((a, i) => a + sig(cands[i].score, mid), 0);
          if (sum > want) lo = mid;
          else hi = mid;
        }
        free.forEach(
          (i) => (nomP[i] = Math.min(0.99, sig(cands[i].score, (lo + hi) / 2))),
        );
      }
    }
    cands.forEach((c, i) => {
      if (locked.has(c.key)) nomP[i] = 1;
    });
  }

  // Win probabilities
  const tau = Math.max(0.45, 0.2 * top);
  let w = cands.map((c, i) => nomP[i] * Math.exp((c.score - top) / tau));
  if (lockWin) w = cands.map((c) => (c.key === lockWin ? 1 : 0));
  const tw = w.reduce((a, b) => a + b, 0) || 1;

  return cands.map((c, i) => ({
    key: c.key,
    film: c.film,
    person: c.person,
    label: labelOf(c.key),
    score: c.score,
    nomP: nomP[i],
    winP: w[i] / tw,
    sources: c.sources,
    fixed: !!fixedKeys,
    locked:
      lockWin === c.key ? "win" : lockNoms.includes(c.key) ? "nom" : undefined,
  }));
}

export function topPredictions(
  targetId: TargetId,
  tc: TargetCat,
  results: Result[],
  s: Settings,
  limit = 12,
) {
  const p = predict(targetId, tc, results, s);
  return p.sort((a, b) => b.nomP - a.nomP || b.winP - a.winP).slice(0, limit);
}

/** Collective film totals across all announced results */
export interface FilmTotal {
  film: string;
  title: string;
  wins: number;
  noms: number;
  score: number;
  byTier: Record<string, number>;
  timeline: { date: string; score: number }[];
}
export function filmTotals(results: Result[], s: Settings): FilmTotal[] {
  const bodyMap = Object.fromEntries(BODIES.map((b) => [b.id, b]));
  const t: Record<string, FilmTotal> = {};
  const events: { film: string; date: string; v: number }[] = [];
  for (const r of results) {
    if (r.body === "oscars_sl") continue;
    const b = bodyMap[r.body];
    if (!b) continue;
    const f = filmById[r.film];
    if (!f) continue;
    const v =
      (s.weights[r.body] ?? 0) *
      (r.type === "nom" ? s.nomValue : TYPE_VALUE[r.type]);
    const x = (t[r.film] ??= {
      film: r.film,
      title: f.title,
      wins: 0,
      noms: 0,
      score: 0,
      byTier: {},
      timeline: [],
    });
    if (r.type === "win") x.wins++;
    else x.noms++;
    x.score += v;
    x.byTier[b.tier] = (x.byTier[b.tier] ?? 0) + v;
    events.push({ film: r.film, date: b.date, v });
  }
  events.sort((a, b) => a.date.localeCompare(b.date));
  for (const e of events) {
    const x = t[e.film];
    const last = x.timeline[x.timeline.length - 1];
    const prev = last?.score ?? 0;
    if (last && last.date === e.date) last.score += e.v;
    else x.timeline.push({ date: e.date, score: prev + e.v });
  }
  return Object.values(t).sort((a, b) => b.score - a.score);
}

export const baseResults = RESULTS;
