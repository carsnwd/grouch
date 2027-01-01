import type { Body, CatalogService } from "../catalog";
import type { Cat, FilmId } from "../data";
import { legacyBaseCategoryId, legacyBodyId, toEventId } from "../data";
import type { Result, ResultsService, RType } from "../results";
import { DEFAULT_NOM_VALUE, type Settings } from "../settings";
import { eventRelevanceMultiplier } from "./coverage";
import type { Target, TargetCat, TargetId } from "./targets";

/** A result row, or a derived "snub" row for missing an announced field. */
export type ScoringRow = Omit<Result, "type"> & {
  readonly type: RType | "snub";
};

type Source = Pick<ScoringRow, "event" | "type" | "cat" | "note">;

export const TYPE_VALUE: Record<RType, number> = {
  win: 1,
  runner: 0.5,
  nom: DEFAULT_NOM_VALUE,
  list: 0.4,
};

export type ModelDeps = {
  catalog: CatalogService;
  resultsService: ResultsService;
};

const OSCARS_SL = toEventId(legacyBodyId("oscars_sl"), "winners");
const INTL = legacyBaseCategoryId("intl");
const DOC = legacyBaseCategoryId("doc");

function boost(
  deps: ModelDeps,
  target: TargetId | null,
  body: Body | undefined,
  film: FilmId,
): number {
  let m = eventRelevanceMultiplier(target, body);
  if (!body) return m;
  if (target === "bafta" && deps.catalog.getFilm(film)?.brit) m *= 1.25;
  return m;
}

export interface Contender {
  key: string;
  film: FilmId;
  person?: string;
  score: number;
  wins: number;
  noms: number;
  sources: Source[];
}

/** Compute contender scores for a base category, for a given target (excludes the target's own bodies). */
export function scoreCategory(
  deps: ModelDeps,
  cat: Cat,
  results: readonly ScoringRow[],
  s: Settings,
  target: Target | null,
  castFilms?: readonly FilmId[],
): Map<string, Contender> {
  const own = target ? target.own : [];
  const m = new Map<string, Contender>();
  const add = (res: ScoringRow, k: string, scale = 1) => {
    const event = deps.catalog.getEvent(res.event);
    const body = event && deps.catalog.getBody(event.body);
    if (event && own.includes(event.body)) return;
    const w = s.weights[res.event] ?? 0;
    const v =
      res.type === "nom"
        ? s.nomValue
        : res.type === "snub"
          ? -s.snubValue
          : TYPE_VALUE[res.type];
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
    c.score += w * v * boost(deps, target?.id ?? null, body, res.film) * scale;
    if (scale === 1) {
      if (res.type === "win") c.wins++;
      else if (res.type !== "snub") c.noms++;
      c.sources.push({
        event: res.event,
        type: res.type,
        cat: res.cat,
        note: res.note,
      });
    }
  };
  if (cat === "cast") {
    // Ensemble proxy: picture strength + sum of acting recognition of the film
    const pic = scoreCategory(deps, "pic", results, s, target);
    const actingCats: readonly Cat[] = ["act", "actr", "sact", "sactr"];
    const acting = actingCats.map((c) =>
      scoreCategory(deps, c, results, s, target),
    );
    // `castFilms` seeds the proxy field (e.g. the central field) so that a
    // picture-only event still contributes to films whose acting evidence
    // lives elsewhere.
    const films = new Set<FilmId>(castFilms);
    for (const mm of acting) {
      for (const c of mm.values()) {
        films.add(c.film);
      }
    }
    films.forEach((f) => {
      const p = pic.get(deps.resultsService.keyOf(f))?.score ?? 0;
      let a = 0,
        n = 0;
      for (const mm of acting) {
        for (const c of mm.values()) {
          if (c.film === f) {
            a += c.score;
            n++;
          }
        }
      }
      const score = p * 0.55 + a * 0.3 + n * 0.8;
      const key = deps.resultsService.keyOf(f);
      m.set(key, {
        key,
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
    if (deps.catalog.baseCategory(res.cat, res.film) !== cat) continue;
    const isPerson = deps.catalog.categories.find((c) => c.id === cat)?.person;
    add(
      res,
      deps.resultsService.keyOf(res.film, isPerson ? res.person : undefined),
    );
  }
  return m;
}

/** Cross-category blending so that strong films lift their director/picture lines. */
function blended(
  deps: ModelDeps,
  cat: Cat,
  results: readonly ScoringRow[],
  s: Settings,
  target: Target | null,
  fieldContenders?: readonly Contender[],
): Contender[] {
  const base = scoreCategory(deps, cat, results, s, target);
  if (!s.crossBlend || (cat !== "pic" && cat !== "dir"))
    return [...base.values()];
  // A miss counts only in its own category: lifting it would punish films
  // for having several minor contenders.
  const lifting = results.filter((r) => r.type !== "snub");
  if (cat === "dir") {
    const pic = scoreCategory(deps, "pic", lifting, s, target);
    // A seeded central field lets event-local scoring still land the
    // picture lift on contenders with no direct director row at this event.
    for (const f of fieldContenders ?? []) {
      if (!base.has(f.key)) {
        base.set(f.key, {
          key: f.key,
          film: f.film,
          person: f.person,
          score: 0,
          wins: 0,
          noms: 0,
          sources: [],
        });
      }
    }
    base.forEach((c) => {
      c.score += 0.2 * (pic.get(deps.resultsService.keyOf(c.film))?.score ?? 0);
    });
    return [...base.values()];
  }
  // picture: lift from director, acting and screenplay strength of the same film
  const liftCats: readonly Cat[] = [
    "dir",
    "act",
    "actr",
    "sact",
    "sactr",
    "oscr",
    "ascr",
  ];
  const others = liftCats.map((c) =>
    scoreCategory(deps, c, lifting, s, target),
  );
  const perFilm = new Map<FilmId, number>();
  for (const mm of others) {
    for (const c of mm.values()) {
      perFilm.set(c.film, (perFilm.get(c.film) ?? 0) + c.score);
    }
  }
  perFilm.forEach((v, f) => {
    const k = deps.resultsService.keyOf(f);
    let c = base.get(k);
    if (!c) {
      c = { key: k, film: f, score: 0, wins: 0, noms: 0, sources: [] };
      base.set(k, c);
    }
    c.score += 0.12 * v;
  });
  return [...base.values()];
}

export function eligible(
  deps: ModelDeps,
  target: TargetId,
  cat: Cat,
  film: FilmId,
): boolean {
  const f = deps.catalog.getFilm(film);
  if (!f) return true;
  if (cat === "intl") {
    if (target === "oscars")
      return deps.resultsService.isOnOscarShortlist(INTL, film);
    return !!f.intl;
  }
  if (cat === "doc")
    return target === "oscars"
      ? deps.resultsService.isOnOscarShortlist(DOC, film)
      : !!f.doc;
  if (cat === "anim") return !!f.anim;
  if (cat === "cast") return !f.doc && !f.anim;
  if (f.anim) return false;
  if (f.doc) {
    if (deps.catalog.getBody(legacyBodyId(target))?.excludesDocs) return false;
    // The Oscars and Critics Choice let documentaries compete for Picture.
    if (cat === "pic" && target !== "oscars" && target !== "cca") return false;
  }
  return true;
}

/** 60-iteration bisection on the logistic threshold so that the expected
 *  number of nominees equals `want`. Returns raw (unclamped) sigmoid values. */
export function nominationCurve(
  scores: readonly number[],
  want: number,
  top: number,
  scale: number,
): number[] {
  const sig = (x: number, thr: number) =>
    1 / (1 + Math.exp(-(x - thr) / scale));
  let lo = -50,
    hi = top + 50;
  for (let it = 0; it < 60; it++) {
    const mid = (lo + hi) / 2;
    const sum = scores.reduce((a, x) => a + sig(x, mid), 0);
    if (sum > want) lo = mid;
    else hi = mid;
  }
  const thr = (lo + hi) / 2;
  return scores.map((x) => sig(x, thr));
}

/** nomP × e^((score − top)/τ), normalized to sum 1; a locked winner takes 100%. */
export function winProbabilities(
  cands: readonly Pick<Contender, "key" | "score">[],
  nomP: readonly number[],
  top: number,
  lockWin: string | undefined,
  temperatureFactor = 1,
): number[] {
  const tau = Math.max(0.45, 0.2 * top) / temperatureFactor;
  let w = cands.map((c, i) => nomP[i] * Math.exp((c.score - top) / tau));
  if (lockWin) w = cands.map((c) => (c.key === lockWin ? 1 : 0));
  const tw = w.reduce((a, b) => a + b, 0) || 1;
  return w.map((x) => x / tw);
}

export interface Prediction {
  readonly key: string;
  readonly film: FilmId;
  readonly person?: string;
  readonly label: string;
  readonly score: number;
  readonly nomP: number;
  readonly winP: number;
  readonly locked?: "nom" | "win";
  readonly fixed?: boolean;
  readonly sources: readonly Source[];
}

const SCREENPLAYS: readonly Cat[] = ["oscr", "ascr"];

/** `results` plus a derived snub row for every contender in the target
 *  category who was eligible for an announced `snubs` field and missed it.
 *  Upcoming events never snub, so a single What-If nomination doesn't turn
 *  everyone else into a miss. */
export function withSnubs(
  deps: ModelDeps,
  target: Target,
  tc: TargetCat,
  results: readonly Result[],
): readonly ScoringRow[] {
  const { catalog, resultsService } = deps;
  const events = catalog.events.filter(
    (e) =>
      e.snubs &&
      e.kind === "nominations" &&
      e.status === "announced" &&
      !target.own.includes(e.body),
  );
  if (tc.base === "cast" || events.length === 0) return results;
  const bases: readonly Cat[] =
    target.id === "gg" && tc.id === "scr" ? SCREENPLAYS : [tc.base];
  const snubs: ScoringRow[] = [];
  for (const base of bases) {
    const person = catalog.categories.find((c) => c.id === base)?.person;
    const contenders = new Map<string, Result>();
    const nominated = new Map<string, Set<string>>();
    for (const r of results) {
      // The target's own rows aren't evidence, so they can't make a contender.
      const body = catalog.getEvent(r.event)?.body;
      if (!body || target.own.includes(body)) continue;
      if (catalog.baseCategory(r.cat, r.film) !== base) continue;
      if (!catalog.getFilm(r.film) || (person && !r.person)) continue;
      const key = resultsService.keyOf(r.film, person ? r.person : undefined);
      if (!contenders.has(key)) contenders.set(key, r);
      if (r.type !== "nom") continue;
      const keys = nominated.get(r.event);
      if (keys) keys.add(key);
      else nominated.set(r.event, new Set([key]));
    }
    for (const event of events) {
      // No recorded nominees here means no field to miss.
      const field = nominated.get(event.id);
      if (!field) continue;
      for (const [key, r] of contenders) {
        if (field.has(key)) continue;
        // Snub events belong to bodies that are also prediction targets.
        const body = event.body as string as TargetId;
        if (!eligible(deps, body, base, r.film)) continue;
        snubs.push({
          event: event.id,
          cat: legacyBaseCategoryId(base),
          type: "snub",
          film: r.film,
          person: person ? r.person : undefined,
        });
      }
    }
  }
  return snubs.length ? [...results, ...snubs] : results;
}

/** The pre-lock scored field for a target category: blended scores filtered
 *  to eligible films. The Globes' combined screenplay merges both
 *  screenplay bases. */
export function categoryContenders(
  deps: ModelDeps,
  target: Target,
  tc: TargetCat,
  results: readonly ScoringRow[],
  s: Settings,
  fieldContenders?: readonly Contender[],
): Contender[] {
  return (
    target.id === "gg" && tc.id === "scr"
      ? [
          ...blended(deps, "oscr", results, s, target),
          ...blended(deps, "ascr", results, s, target),
        ]
      : fieldContenders && tc.base === "cast"
        ? [
            ...scoreCategory(
              deps,
              tc.base,
              results,
              s,
              target,
              fieldContenders.map((c) => c.film),
            ).values(),
          ]
        : blended(deps, tc.base, results, s, target, fieldContenders)
  ).filter((c) => eligible(deps, target.id, tc.base, c.film));
}

export interface ScoredField {
  /** Contenders sorted by score descending — the central display order. */
  readonly cands: readonly Contender[];
  /** The field is a fixed announced slate (nomP is 1 for everyone). */
  readonly fixed: boolean;
  /** Effective locked-nomination keys (already in field order). */
  readonly lockNoms: readonly string[];
  readonly lockWin: string | undefined;
}

/** Scored field plus effective locks: announced fixed slates and scenario
 *  nomination/winner locks are forced into the field with a zero-score
 *  basis when they are not already scored. */
export function fieldCandidates(
  deps: ModelDeps,
  target: Target,
  tc: TargetCat,
  results: readonly Result[],
  s: Settings,
): ScoredField {
  const { resultsService } = deps;
  let cands = categoryContenders(
    deps,
    target,
    tc,
    withSnubs(deps, target, tc, results),
    s,
  );

  const isPerson = deps.catalog.categories.find(
    (c) => c.id === tc.base,
  )?.person;
  const toKey = (r: Result) =>
    resultsService.keyOf(r.film, isPerson ? r.person : undefined);
  // A lock can only force in a real, eligible contender: person categories
  // require a named person (no free-text people).
  const canLock = (r: Result) =>
    deps.catalog.getFilm(r.film) !== undefined &&
    eligible(deps, target.id, tc.base, r.film) &&
    (!isPerson || !!r.person);

  // Fixed field (already-announced nominees, e.g. Golden Globes)
  let fixedKeys: string[] | null = null;
  let fixedRows: readonly Result[] = [];
  if (tc.fixedFrom) {
    fixedRows = resultsService
      .byEventCategory(tc.fixedFrom, tc.id, results)
      .filter((r) => r.type === "nom");
    fixedKeys = fixedRows.map(toKey);
  }
  // Scenario locks (a fixed field is already announced, not a lock)
  const lockNomRows =
    target.nomEvent && !tc.fixedFrom
      ? resultsService
          .byEventCategory(target.nomEvent, tc.id, results)
          .filter(canLock)
      : [];
  const lockWinRow = resultsService
    .byEventCategory(target.winEvent, tc.id, results)
    .find(
      (r) =>
        r.type === "win" &&
        (fixedKeys ? fixedKeys.includes(toKey(r)) : canLock(r)),
    );
  const lockNoms = lockNomRows.map(toKey);
  const lockWin = lockWinRow ? toKey(lockWinRow) : undefined;

  const ensure = (r: Result) => {
    const k = toKey(r);
    if (!cands.find((c) => c.key === k)) {
      cands.push({
        key: k,
        film: r.film,
        person: isPerson ? r.person : undefined,
        score: 0,
        wins: 0,
        noms: 0,
        sources: [],
      });
    }
  };
  fixedRows.forEach(ensure);
  lockNomRows.forEach(ensure);
  if (lockWinRow) ensure(lockWinRow);
  const keys = fixedKeys;
  if (keys) cands = cands.filter((c) => keys.includes(c.key));

  cands.sort((a, b) => b.score - a.score);
  return { cands, fixed: !!fixedKeys, lockNoms, lockWin };
}

/** Post-lock probabilities for a scored field, shared by the central
 *  predict() path and confidence draws. `temperatureFactor < 1` flattens
 *  both curves for thin evidence; `1` keeps the authored arithmetic. */
export function fieldProbabilities(
  cands: readonly Pick<Contender, "key" | "score">[],
  slots: number,
  fixed: boolean,
  lockNoms: readonly string[],
  lockWin: string | undefined,
  temperatureFactor: number,
): { nomP: number[]; winP: number[] } {
  const N = slots;
  let top = 0.5;
  for (const c of cands) if (c.score > top) top = c.score;

  // Nomination probabilities
  let nomP: number[];
  if (fixed) nomP = cands.map(() => 1);
  else {
    const n = cands.length;
    const scale = Math.max(0.35, 0.08 * top) / temperatureFactor;
    const locked = new Set(lockNoms);
    if (lockWin) locked.add(lockWin);
    const lockedCount = cands.filter((c) => locked.has(c.key)).length;
    const full = lockNoms.length >= N;
    const want = Math.max(0, Math.min(N, n) - lockedCount);
    const free = cands
      .map((c, i) => (locked.has(c.key) ? -1 : i))
      .filter((i) => i >= 0);
    nomP = cands.map(() => 0);
    if (!full && want > 0 && free.length) {
      if (free.length <= want) {
        // Underfilled field: shrink score ratios about the open-field
        // average as evidence thins, preserving the factor-1 path exactly.
        const mean =
          temperatureFactor === 1
            ? 0
            : free.reduce((sum, i) => sum + cands[i].score / top, 0) /
              free.length;
        free.forEach((i) => {
          const relative = cands[i].score / top;
          const adjusted =
            temperatureFactor === 1
              ? relative
              : mean + temperatureFactor * (relative - mean);
          nomP[i] = Math.max(0, Math.min(0.97, 0.55 + 0.45 * adjusted));
        });
      } else {
        const curve = nominationCurve(
          free.map((i) => cands[i].score),
          want,
          top,
          scale,
        );
        free.forEach((i, j) => {
          nomP[i] = Math.min(0.99, curve[j]);
        });
      }
    }
    cands.forEach((c, i) => {
      if (locked.has(c.key)) nomP[i] = 1;
    });
  }

  // Win probabilities
  const winP = winProbabilities(cands, nomP, top, lockWin, temperatureFactor);
  return { nomP, winP };
}

export function predict(
  deps: ModelDeps,
  target: Target,
  tc: TargetCat,
  results: readonly Result[],
  s: Settings,
  temperatureFactor = 1,
): Prediction[] {
  const { resultsService } = deps;
  const field = fieldCandidates(deps, target, tc, results, s);
  const { cands, fixed, lockNoms, lockWin } = field;
  const { nomP, winP } = fieldProbabilities(
    cands,
    tc.slots,
    fixed,
    lockNoms,
    lockWin,
    temperatureFactor,
  );

  return cands.map((c, i) => ({
    key: c.key,
    film: c.film,
    person: c.person,
    label: resultsService.labelOf(c.film, c.person),
    score: c.score,
    nomP: nomP[i],
    winP: winP[i],
    sources: c.sources,
    fixed,
    locked:
      lockWin === c.key ? "win" : lockNoms.includes(c.key) ? "nom" : undefined,
  }));
}

/** Collective film totals across all announced results */
export interface FilmTotal {
  readonly film: FilmId;
  readonly title: string;
  readonly wins: number;
  readonly noms: number;
  readonly score: number;
  readonly byTier: Readonly<Partial<Record<string, number>>>;
  readonly timeline: readonly {
    readonly date: string;
    readonly score: number;
  }[];
}

interface FilmTotalWork {
  film: FilmId;
  title: string;
  wins: number;
  noms: number;
  score: number;
  byTier: Partial<Record<string, number>>;
  timeline: { date: string; score: number }[];
}

export function filmTotals(
  deps: ModelDeps,
  results: readonly Result[],
  s: Settings,
): FilmTotal[] {
  const { catalog } = deps;
  const totals = new Map<FilmId, FilmTotalWork>();
  const events: { film: FilmId; date: string; v: number }[] = [];
  for (const r of results) {
    if (r.event === OSCARS_SL) continue;
    const event = catalog.getEvent(r.event);
    const b = event && catalog.getBody(event.body);
    if (!event || !b) continue;
    const f = catalog.getFilm(r.film);
    if (!f) continue;
    const v =
      (s.weights[r.event] ?? 0) *
      (r.type === "nom" ? s.nomValue : TYPE_VALUE[r.type]);
    let x = totals.get(r.film);
    if (!x) {
      x = {
        film: r.film,
        title: f.title,
        wins: 0,
        noms: 0,
        score: 0,
        byTier: {},
        timeline: [],
      };
      totals.set(r.film, x);
    }
    if (r.type === "win") x.wins++;
    else x.noms++;
    x.score += v;
    x.byTier[b.tier] = (x.byTier[b.tier] ?? 0) + v;
    events.push({ film: r.film, date: event.date, v });
  }
  events.sort((a, b) => a.date.localeCompare(b.date));
  for (const e of events) {
    const x = totals.get(e.film);
    if (!x) continue;
    const last = x.timeline[x.timeline.length - 1];
    const prev = last?.score ?? 0;
    if (last && last.date === e.date) last.score += e.v;
    else x.timeline.push({ date: e.date, score: prev + e.v });
  }
  return [...totals.values()].sort((a, b) => b.score - a.score);
}
