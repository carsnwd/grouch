import {
  Button,
  Callout,
  Card,
  Classes,
  Drawer,
  H4,
  H5,
  HTMLSelect,
  HTMLTable,
  Intent,
  Navbar,
  NonIdealState,
  Section,
  SectionCard,
  SegmentedControl,
  Slider,
  Switch,
  Tab,
  Tabs,
  Tag,
} from "@blueprintjs/core";
import React, { useEffect, useMemo, useState } from "react";
import {
  BODIES,
  Body,
  bodyById,
  CATS,
  catLabel,
  filmById,
  RESULTS,
  Result,
  TIERS,
  Tier,
  UPCOMING_EXTRA,
} from "./data";
import {
  baseCat,
  defaultSettings,
  filmTotals,
  keyOf,
  Prediction,
  predict,
  Settings,
  TARGETS,
  TargetCat,
  TargetId,
  targetById,
} from "./engine";
import { FestivalsPage } from "./features/festivals/FestivalsPage";
import { FilmsPage } from "./features/films/FilmsPage";
import { GrouchWordmark } from "./shared/brand";
import { ProbBar, TierStackBar } from "./shared/charts";
import { fmtDate, pct } from "./shared/format";
import { ContenderTitle } from "./shared/ui/ContenderTitle";
import { MiniBar } from "./shared/ui/MiniBar";
import { StatusTag } from "./shared/ui/StatusTag";
import { Swatch } from "./shared/ui/Swatch";

const TODAY = "2026-12-19";
const LS_KEY = "awards-tracker-v1";
const tierIntent: Record<Tier, Intent> = {
  S: Intent.PRIMARY,
  A: Intent.WARNING,
  B: Intent.SUCCESS,
  C: Intent.NONE,
  D: Intent.NONE,
};

interface Persist {
  weights?: Record<string, number>;
  nomValue?: number;
  crossBlend?: boolean;
  scenario?: Result[];
}
function load(): Persist {
  try {
    return JSON.parse(localStorage.getItem(LS_KEY) || "{}");
  } catch {
    return {};
  }
}
function save(p: Persist) {
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(p));
  } catch {
    /* storage unavailable */
  }
}

/* ---------------- Dashboard ---------------- */
function Dashboard({
  results,
  settings,
  go,
}: {
  results: Result[];
  settings: Settings;
  go: (t: string) => void;
}) {
  const totals = useMemo(
    () => filmTotals(results, settings),
    [results, settings],
  );
  const top = totals.slice(0, 10).map((f) => ({
    name: f.title.length > 20 ? f.title.slice(0, 19) + "…" : f.title,
    ...f.byTier,
  }));
  const announced = BODIES.filter((b) => b.status !== "upcoming").length;
  const upcoming = [
    ...BODIES.filter((b) => b.status === "upcoming").map((b) => ({
      date: b.date,
      label: b.name + (b.note ? ` (${b.note})` : ""),
    })),
    ...UPCOMING_EXTRA,
  ]
    .filter((e) => e.date >= TODAY)
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 8);
  const daysTo = (d: string) =>
    Math.round((new Date(d).getTime() - new Date(TODAY).getTime()) / 864e5);
  const oscar = targetById.oscars;

  return (
    <div className="page">
      <div className="kpis">
        <Card className="kpi">
          <div className="kpi-v">{announced}</div>
          <div className="kpi-l">bodies reporting</div>
        </Card>
        <Card className="kpi">
          <div className="kpi-v">{results.length}</div>
          <div className="kpi-l">results tracked</div>
        </Card>
        <Card className="kpi">
          <div className="kpi-v">{daysTo("2027-01-21")}</div>
          <div className="kpi-l">days to Oscar noms</div>
        </Card>
        <Card className="kpi">
          <div className="kpi-v">{totals[0]?.title}</div>
          <div className="kpi-l">collective leader</div>
        </Card>
      </div>

      <Section
        title="Oscar frontrunners"
        icon="star"
        compact
        rightElement={
          <Button
            minimal
            small
            rightIcon="arrow-right"
            text="All predictions"
            onClick={() => go("pred")}
          />
        }
      >
        <SectionCard padded={false}>
          <HTMLTable compact striped className="full">
            <thead>
              <tr>
                <th>Category</th>
                <th>Frontrunner</th>
                <th>Win</th>
                <th className="hide-sm">Next</th>
              </tr>
            </thead>
            <tbody>
              {oscar.cats.map((tc) => {
                const p = predict("oscars", tc, results, settings).sort(
                  (a, b) => b.winP - a.winP,
                );
                const leader = p[0];
                return (
                  <tr key={tc.id}>
                    <td className="muted">{tc.label}</td>
                    <td>
                      {leader ? (
                        <ContenderTitle
                          person={leader.person}
                          title={filmById[leader.film]?.title ?? leader.film}
                        />
                      ) : (
                        "—"
                      )}
                    </td>
                    <td style={{ minWidth: 90 }}>
                      <MiniBar v={p[0]?.winP ?? 0} />
                    </td>
                    <td className="hide-sm muted small">
                      {p[1] ? `${p[1].label} · ${pct(p[1].winP)}` : ""}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </HTMLTable>
        </SectionCard>
      </Section>

      <div className="grid2">
        <Section
          title="Collective weighted score — top 10 films"
          icon="horizontal-bar-chart"
          compact
        >
          <SectionCard>
            <TierStackBar data={top} height={340} tiers={TIERS} />
            <p className="muted small">
              Each result counts as body weight × result value (win 1, runner-up
              0.5, list mention 0.4, nomination {settings.nomValue}). Segments
              show which tier of awards the score came from.
            </p>
          </SectionCard>
        </Section>
        <Section title="Coming up" icon="calendar" compact>
          <SectionCard padded={false}>
            <HTMLTable compact className="full">
              <tbody>
                {upcoming.map((u, i) => (
                  <tr key={i}>
                    <td className="nowrap">
                      <Tag minimal>{fmtDate(u.date)}</Tag>
                    </td>
                    <td>{u.label}</td>
                    <td className="muted small nowrap">{daysTo(u.date)}d</td>
                  </tr>
                ))}
              </tbody>
            </HTMLTable>
          </SectionCard>
        </Section>
      </div>
    </div>
  );
}

/* ---------------- Bodies ---------------- */
function Bodies({
  results,
  settings,
  setWeight,
  resetWeights,
}: {
  results: Result[];
  settings: Settings;
  setWeight: (id: string, w: number) => void;
  resetWeights: () => void;
}) {
  const [tier, setTier] = useState<string>("all");
  const [status, setStatus] = useState<string>("all");
  const [open, setOpen] = useState<Body | null>(null);
  const list = BODIES.filter(
    (b) =>
      (tier === "all" || b.tier === tier) &&
      (status === "all" || b.status === status),
  ).sort((a, b) => a.date.localeCompare(b.date));
  const counts = (id: string) => {
    const rs = results.filter((r) => r.body === id);
    return { w: rs.filter((r) => r.type === "win").length, n: rs.length };
  };
  const bodyRes = open ? results.filter((r) => r.body === open.id) : [];
  const grouped: Record<string, Result[]> = {};
  bodyRes.forEach((r) => (grouped[r.cat] ??= []).push(r));

  return (
    <div className="page">
      <div className="filters">
        <HTMLSelect
          value={tier}
          onChange={(e) => setTier(e.currentTarget.value)}
          options={[
            { value: "all", label: "All tiers" },
            ...Object.entries(TIERS).map(([k, v]) => ({
              value: k,
              label: `Tier ${k} — ${v}`,
            })),
          ]}
        />
        <HTMLSelect
          value={status}
          onChange={(e) => setStatus(e.currentTarget.value)}
          options={[
            { value: "all", label: "Any status" },
            { value: "announced", label: "Winners in" },
            { value: "noms", label: "Nominations in" },
            { value: "upcoming", label: "Upcoming" },
          ]}
        />
        <Button icon="reset" text="Reset weights" onClick={resetWeights} />
      </div>
      <Callout intent={Intent.PRIMARY} icon="info-sign" className="mb">
        Drag a weight to change how much that body counts. Every prediction and
        total updates right away. Oscar and target-show entries have no weight
        for their own predictions.
      </Callout>
      <Card className="nopad scroll-x">
        <HTMLTable compact striped interactive className="full">
          <thead>
            <tr>
              <th>Body</th>
              <th>Date</th>
              <th>Status</th>
              <th className="hide-sm">Results</th>
              <th style={{ minWidth: 150 }}>Weight</th>
            </tr>
          </thead>
          <tbody>
            {list.map((b) => {
              const c = counts(b.id);
              return (
                <tr key={b.id}>
                  <td onClick={() => setOpen(b)} className="clickable">
                    <div className="c-name">
                      <Swatch tier={b.tier} /> {b.short}
                    </div>
                    <div className="c-sub">{b.name}</div>
                  </td>
                  <td className="nowrap small">{fmtDate(b.date)}</td>
                  <td>
                    <StatusTag status={b.status} />
                  </td>
                  <td className="hide-sm small muted">
                    {c.n ? `${c.w} wins · ${c.n} total` : "—"}
                  </td>
                  <td>
                    <Slider
                      min={0}
                      max={10}
                      stepSize={0.25}
                      labelRenderer={false}
                      value={settings.weights[b.id] ?? 0}
                      onChange={(v) => setWeight(b.id, v)}
                    />
                    <div className="small muted center">
                      {(settings.weights[b.id] ?? 0).toFixed(2)}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </HTMLTable>
      </Card>
      <Drawer
        isOpen={!!open}
        onClose={() => setOpen(null)}
        title={open?.name}
        size="min(520px, 100%)"
        className={Classes.DARK}
        icon="trophy"
      >
        {open && (
          <div className={Classes.DRAWER_BODY}>
            <div className="drawer-pad">
              <p>
                <Tag intent={tierIntent[open.tier]} minimal>
                  Tier {open.tier} — {TIERS[open.tier]}
                </Tag>{" "}
                {<StatusTag status={open.status} />}{" "}
                <span className="muted small">{fmtDate(open.date)}</span>
              </p>
              {open.note && <p className="muted">{open.note}</p>}
              {!bodyRes.length && (
                <NonIdealState
                  icon="time"
                  title="No results yet"
                  description="Use What-If to simulate this event's outcome."
                />
              )}
              {Object.entries(grouped).map(([cat, rs]) => (
                <div key={cat} className="mb">
                  <H5>
                    {catLabel(cat.replace(/_d$|_mc$/, "")) +
                      (cat.endsWith("_d")
                        ? " — Drama"
                        : cat.endsWith("_mc")
                          ? " — Musical/Comedy"
                          : "")}
                  </H5>
                  {rs
                    .sort(
                      (a, b) =>
                        (a.type === "win" ? -1 : 1) -
                        (b.type === "win" ? -1 : 1),
                    )
                    .map((r, i) => (
                      <div key={i} className="res-row">
                        <Tag
                          minimal
                          intent={
                            r.type === "win"
                              ? Intent.SUCCESS
                              : r.type === "runner"
                                ? Intent.WARNING
                                : Intent.NONE
                          }
                        >
                          {r.type === "list" ? "list" : r.type}
                        </Tag>
                        <span>
                          {r.person ? `${r.person} — ` : ""}
                          <i>{filmById[r.film]?.title}</i>
                          {r.note ? (
                            <span className="muted small"> · {r.note}</span>
                          ) : null}
                        </span>
                      </div>
                    ))}
                </div>
              ))}
            </div>
          </div>
        )}
      </Drawer>
    </div>
  );
}

/* ---------------- Predictions ---------------- */
function Predictions({
  results,
  base,
  settings,
  addScenario,
}: {
  results: Result[];
  base: Result[];
  settings: Settings;
  addScenario: (r: Result) => void;
}) {
  const [tid, setTid] = useState<TargetId>("oscars");
  const target = targetById[tid];
  const [cid, setCid] = useState<string>(target.cats[0].id);
  useEffect(() => {
    if (!target.cats.find((c) => c.id === cid)) setCid(target.cats[0].id);
  }, [tid]);
  const tc = target.cats.find((c) => c.id === cid) ?? target.cats[0];
  const preds = useMemo(
    () =>
      predict(tid, tc, results, settings)
        .sort((a, b) => b.nomP - a.nomP || b.winP - a.winP)
        .slice(0, 12),
    [tid, tc, results, settings],
  );
  const basePreds = useMemo(
    () =>
      Object.fromEntries(
        predict(tid, tc, base, settings).map((p) => [p.key, p]),
      ),
    [tid, tc, base, settings],
  );
  const chart = [...preds]
    .sort((a, b) => b.winP - a.winP)
    .slice(0, 8)
    .map((p) => ({
      name: p.label.length > 20 ? p.label.slice(0, 19) + "…" : p.label,
      win: p.winP * 100,
    }));
  const fixed = preds[0]?.fixed;
  const isPerson = CATS.find((c) => c.id === tc.base)?.person;

  const lock = (p: Prediction, type: "nom" | "win") => {
    const body = type === "nom" ? target.nomBody! : target.winBody;
    addScenario({
      body,
      cat: tc.id,
      type,
      film: p.film,
      person: isPerson ? p.person : undefined,
    });
  };

  return (
    <div className="page">
      <div className="filters">
        <SegmentedControl
          value={tid}
          onValueChange={(v) => setTid(v as TargetId)}
          options={TARGETS.map((t) => ({
            value: t.id,
            label:
              t.id === "sag"
                ? "Actor Awards"
                : t.id === "gg"
                  ? "Globes"
                  : t.id === "oscars"
                    ? "Oscars"
                    : "BAFTA",
          }))}
        />
        <HTMLSelect
          value={tc.id}
          onChange={(e) => setCid(e.currentTarget.value)}
          options={target.cats.map((c) => ({ value: c.id, label: c.label }))}
        />
      </div>
      <p className="muted small">
        {target.name} · {target.date} ·{" "}
        {fixed
          ? "Nominees announced, so only the winner is predicted."
          : `${tc.slots} nomination slots predicted.`}
      </p>
      <div className="grid2">
        <Card className="nopad scroll-x">
          <HTMLTable compact striped className="full">
            <thead>
              <tr>
                <th>Contender</th>
                {!fixed && <th>Nom</th>}
                <th>Win</th>
                <th className="hide-sm">Δ vs real</th>
                <th>Lock</th>
              </tr>
            </thead>
            <tbody>
              {preds.map((p) => {
                const b = basePreds[p.key];
                const d = b ? p.winP - b.winP : p.winP;
                return (
                  <tr key={p.key}>
                    <td>
                      <ContenderTitle
                        person={p.person}
                        title={filmById[p.film]?.title ?? p.film}
                      />
                      {p.locked && (
                        <Tag minimal intent={Intent.SUCCESS} className="ml">
                          locked {p.locked}
                        </Tag>
                      )}
                    </td>
                    {!fixed && (
                      <td style={{ minWidth: 80 }}>
                        <MiniBar v={p.nomP} intent="nom" />
                      </td>
                    )}
                    <td style={{ minWidth: 80 }}>
                      <MiniBar v={p.winP} />
                    </td>
                    <td className="hide-sm small">
                      {Math.abs(d) >= 0.005 ? (
                        <span className={d > 0 ? "up" : "down"}>
                          {d > 0 ? "▲" : "▼"} {(Math.abs(d) * 100).toFixed(0)}
                        </span>
                      ) : (
                        <span className="muted">—</span>
                      )}
                    </td>
                    <td className="nowrap">
                      {!fixed && target.nomBody && (
                        <Button
                          small
                          minimal
                          icon="tick"
                          title="Lock as nominee"
                          onClick={() => lock(p, "nom")}
                        />
                      )}
                      <Button
                        small
                        minimal
                        icon="crown"
                        title="Lock as winner"
                        onClick={() => lock(p, "win")}
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </HTMLTable>
        </Card>
        <Card>
          <H5>Win probability — {tc.label}</H5>
          <ProbBar data={chart} height={Math.max(180, chart.length * 34)} />
          {preds[0] && (
            <div className="small muted mt">
              <b>Why {preds[0].label} leads:</b>{" "}
              {preds[0].sources
                .filter((s) => s.type === "win")
                .map((s) => bodyById[s.body]?.short)
                .filter((v, i, a) => a.indexOf(v) === i)
                .join(", ") || "nominations only so far"}
              .
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}

/* ---------------- What-If ---------------- */
const NOMSRC: Record<string, string> = {
  cca_w: "cca",
  gg_w: "gg",
  spirit_w: "spirit",
  london_w: "london",
};
function targetFor(bodyId: string): {
  tid: TargetId;
  tc: (cat: string) => TargetCat | undefined;
} {
  const t = TARGETS.find((t) => t.nomBody === bodyId || t.winBody === bodyId);
  if (t) return { tid: t.id, tc: (cat) => t.cats.find((c) => c.id === cat) };
  return {
    tid: "oscars",
    tc: (cat) => targetById.oscars.cats.find((c) => c.id === cat),
  };
}

function WhatIf({
  results,
  base,
  settings,
  scenario,
  addScenario,
  removeScenario,
  clearScenario,
}: {
  results: Result[];
  base: Result[];
  settings: Settings;
  scenario: Result[];
  addScenario: (r: Result) => void;
  removeScenario: (i: number) => void;
  clearScenario: () => void;
}) {
  const events = BODIES.filter((b) => b.status === "upcoming");
  const [ev, setEv] = useState<string>(events[0].id);
  const body = bodyById[ev];
  const catOpts =
    ev === "gg_w"
      ? targetById.gg.cats.map((c) => ({ value: c.id, label: c.label }))
      : ev.startsWith("sag")
        ? targetById.sag.cats.map((c) => ({ value: c.id, label: c.label }))
        : (body.cats ?? []).map((c) => ({ value: c, label: catLabel(c) }));
  const [cat, setCat] = useState(catOpts[0]?.value);
  useEffect(() => setCat(catOpts[0]?.value), [ev]);
  const type: "win" | "nom" = ev.endsWith("_n") ? "nom" : "win";
  const { tid, tc } = targetFor(ev);
  const tcat =
    tc(cat) ??
    (cat === "cast"
      ? targetById.sag.cats[4]
      : targetById.oscars.cats.find(
          (c) =>
            c.id ===
            baseCat({ body: "", cat, type: "win", film: "" } as Result),
        ));
  const isPerson = CATS.find((c) => c.id === tcat?.base)?.person;
  let options: { key: string; film: string; person?: string; label: string }[] =
    [];
  if (NOMSRC[ev]) {
    options = base
      .filter(
        (r) => r.body === NOMSRC[ev] && (r.cat === cat || baseCat(r) === cat),
      )
      .map((r) => ({
        key: keyOf(r.film, r.person),
        film: r.film,
        person: r.person,
        label: r.person
          ? `${r.person} — ${filmById[r.film]?.title}`
          : filmById[r.film]?.title,
      }));
  }
  if (!options.length && tcat) {
    options = predict(tid, tcat, results, settings)
      .sort((a, b) => b.nomP - a.nomP)
      .slice(0, 15)
      .map((p) => ({
        key: p.key,
        film: p.film,
        person: p.person,
        label: p.person
          ? `${p.person} — ${filmById[p.film]?.title}`
          : filmById[p.film]?.title,
      }));
  }
  const [pick, setPick] = useState<string>("");
  useEffect(() => setPick(options[0]?.key ?? ""), [ev, cat, options.length]);

  const add = () => {
    const o = options.find((x) => x.key === pick);
    if (!o) return;
    addScenario({
      body: ev,
      cat,
      type,
      film: o.film,
      person: isPerson ? o.person : undefined,
    });
  };

  // Impact on Oscars
  const impact = targetById.oscars.cats.map((c) => {
    const now = predict("oscars", c, results, settings).sort(
      (a, b) => b.winP - a.winP,
    );
    const was = Object.fromEntries(
      predict("oscars", c, base, settings).map((p) => [p.key, p]),
    );
    const wasTop = predict("oscars", c, base, settings).sort(
      (a, b) => b.winP - a.winP,
    )[0];
    const movers = now
      .map((p) => ({
        p,
        d: p.winP - (was[p.key]?.winP ?? 0),
        dn: p.nomP - (was[p.key]?.nomP ?? 0),
      }))
      .filter((m) => Math.abs(m.d) >= 0.01 || Math.abs(m.dn) >= 0.03)
      .sort((a, b) => Math.abs(b.d) - Math.abs(a.d))
      .slice(0, 3);
    return { c, now: now[0], wasTop, movers };
  });

  return (
    <div className="page">
      <Callout icon="lab-test" intent={Intent.PRIMARY} className="mb">
        Simulate an upcoming event's outcome, or lock a target show's nominee or
        winner. The simulated result feeds every model at that body's weight.
        Your picks are saved in this browser.
      </Callout>
      <Card className="mb">
        <div className="whatif-form">
          <label>
            Event
            <HTMLSelect
              fill
              value={ev}
              onChange={(e) => setEv(e.currentTarget.value)}
              options={events.map((b) => ({
                value: b.id,
                label: `${fmtDate(b.date)} · ${b.short}`,
              }))}
            />
          </label>
          <label>
            Category
            <HTMLSelect
              fill
              value={cat}
              onChange={(e) => setCat(e.currentTarget.value)}
              options={catOpts}
            />
          </label>
          <label>
            {type === "nom" ? "Nominee" : "Winner"}
            <HTMLSelect
              fill
              value={pick}
              onChange={(e) => setPick(e.currentTarget.value)}
              options={options.map((o) => ({ value: o.key, label: o.label }))}
            />
          </label>
          <Button
            intent={Intent.PRIMARY}
            icon="add"
            text={type === "nom" ? "Add nomination" : "Add win"}
            onClick={add}
            disabled={!pick}
          />
        </div>
      </Card>
      <div className="grid2">
        <Section
          title={`Your scenario (${scenario.length})`}
          icon="git-branch"
          compact
          rightElement={
            scenario.length ? (
              <Button
                small
                minimal
                intent={Intent.DANGER}
                icon="trash"
                text="Clear"
                onClick={clearScenario}
              />
            ) : undefined
          }
        >
          <SectionCard>
            {!scenario.length && (
              <NonIdealState
                icon="lab-test"
                title="No simulated results"
                description="Add a pick above, or use the lock buttons on the Predictions tab."
              />
            )}
            {scenario.map((r, i) => (
              <div key={i} className="res-row">
                <Tag
                  minimal
                  intent={r.type === "win" ? Intent.SUCCESS : Intent.WARNING}
                >
                  {r.type}
                </Tag>
                <span className="grow">
                  <b>{bodyById[r.body]?.short}</b> ·{" "}
                  {r.body === "gg_w"
                    ? targetById.gg.cats.find((c) => c.id === r.cat)?.label
                    : r.body.startsWith("sag")
                      ? targetById.sag.cats.find((c) => c.id === r.cat)?.label
                      : catLabel(r.cat)}{" "}
                  — {r.person ? `${r.person}, ` : ""}
                  <i>{filmById[r.film]?.title}</i>
                </span>
                <Button
                  small
                  minimal
                  icon="cross"
                  onClick={() => removeScenario(i)}
                />
              </div>
            ))}
          </SectionCard>
        </Section>
        <Section title="Impact on Oscar predictions" icon="changes" compact>
          <SectionCard padded={false}>
            <HTMLTable compact striped className="full">
              <thead>
                <tr>
                  <th>Category</th>
                  <th>Leader now</th>
                  <th>Movers (win Δ)</th>
                </tr>
              </thead>
              <tbody>
                {impact.map(({ c, now, wasTop, movers }) => (
                  <tr key={c.id}>
                    <td className="muted small">{c.label}</td>
                    <td>
                      {now?.label}{" "}
                      <span className="muted small">{pct(now?.winP ?? 0)}</span>
                      {wasTop && now && wasTop.key !== now.key && (
                        <Tag minimal intent={Intent.WARNING} className="ml">
                          new
                        </Tag>
                      )}
                    </td>
                    <td className="small">
                      {movers.length ? (
                        movers.map((m) => (
                          <div key={m.p.key}>
                            <span className={m.d >= 0 ? "up" : "down"}>
                              {m.d >= 0 ? "▲" : "▼"}
                              {(Math.abs(m.d) * 100).toFixed(0)}
                            </span>{" "}
                            {m.p.label}
                          </div>
                        ))
                      ) : (
                        <span className="muted">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </HTMLTable>
          </SectionCard>
        </Section>
      </div>
    </div>
  );
}

/* ---------------- Method ---------------- */
function Method({
  settings,
  setNomValue,
  setCross,
}: {
  settings: Settings;
  setNomValue: (v: number) => void;
  setCross: (b: boolean) => void;
}) {
  return (
    <div className="page narrow">
      <Card className="mb">
        <H4>How the odds are built</H4>
        <ol className="method">
          <li>
            <b>Score.</b> Each contender's score is the sum over every result of{" "}
            <i>body weight × result value</i>. A win counts 1, a runner-up 0.5
            and a list mention (AFI, NBR Top 10, shortlists) 0.4. A nomination
            counts as set below.
          </li>
          <li>
            <b>Target relevance.</b> For BAFTA, UK bodies (London Critics, BIFA)
            count ×1.6 and British films ×1.25. Festivals count less for the
            Actor Awards (×0.6) and the Globes (×0.8). A show's own results
            never count toward predicting that show.
          </li>
          <li>
            <b>Cross-category lift.</b> Picture gets 12% of a film's director,
            acting and screenplay strength. Director gets 20% of picture
            strength.
          </li>
          <li>
            <b>Nominations.</b> A logistic curve is fitted to each category's
            scores. Its threshold is set so the expected number of nominees
            equals the open slots (10 for Best Picture, 5–6 elsewhere). Where
            the field is already announced (the Globes), it's used as is.
          </li>
          <li>
            <b>Winners.</b> Nomination probability × e
            <sup>(score − leader)/τ</sup>, normalized so each category sums to
            100%. Locked winners take 100%.
          </li>
          <li>
            <b>Eligibility.</b> Oscar International and Documentary are limited
            to the Dec 15 shortlists. The Actor Awards cast category excludes
            documentaries.
          </li>
        </ol>
        <p className="muted small">
          These are heuristic estimates, not a trained model. The
          regional-critics data comes from the AwardsWatch critics tally, which
          lists only contenders with 2+ wins, so single wins from those groups
          aren't counted.
        </p>
      </Card>
      <Card>
        <H5>Model settings</H5>
        <label className="small">
          Nomination value: {settings.nomValue.toFixed(2)}
        </label>
        <Slider
          min={0}
          max={1}
          stepSize={0.05}
          value={settings.nomValue}
          onChange={setNomValue}
          labelStepSize={0.25}
        />
        <Switch
          className="mt"
          checked={settings.crossBlend}
          label="Cross-category lift"
          onChange={(e) => setCross(e.currentTarget.checked)}
        />
        <p className="muted small mt">
          Tier defaults: S industry guilds/BAFTA (6–10), A Critics Choice/Globes
          (4.5–5), B NYFCC/LAFCA/NBR/AFI (2.5–3.5), C festivals and shortlists
          (1.5–3.5), D regional critics (0.75–1.5).
        </p>
      </Card>
    </div>
  );
}

/* ---------------- App ---------------- */
export default function App() {
  const persisted = useMemo(load, []);
  const [settings, setSettings] = useState<Settings>(() => {
    const d = defaultSettings();
    return {
      weights: { ...d.weights, ...(persisted.weights ?? {}) },
      nomValue: persisted.nomValue ?? d.nomValue,
      crossBlend: persisted.crossBlend ?? d.crossBlend,
    };
  });
  const [scenario, setScenario] = useState<Result[]>(persisted.scenario ?? []);
  const [tab, setTab] = useState("dash");
  useEffect(() => save({ ...settings, scenario }), [settings, scenario]);
  const results = useMemo(() => [...RESULTS, ...scenario], [scenario]);

  const addScenario = (r: Result) =>
    setScenario((s) => {
      // a winner/nominee lock replaces an earlier pick for the same body+category+contender
      const same = (x: Result) =>
        x.body === r.body &&
        x.cat === r.cat &&
        (r.type === "win"
          ? x.type === "win"
          : keyOf(x.film, x.person) === keyOf(r.film, r.person));
      return [...s.filter((x) => !same(x)), r];
    });

  return (
    <div className={`${Classes.DARK} app`}>
      <Navbar className="nav">
        <Navbar.Group>
          <Navbar.Heading className="brand">
            <GrouchWordmark height={26} />
          </Navbar.Heading>
          <span className="brand-sub">
            Awards season 2026–27
            <span className="hide-sm"> · data through {fmtDate(TODAY)}</span>
          </span>
        </Navbar.Group>
        <Navbar.Group align="right">
          {scenario.length > 0 && (
            <Tag
              intent={Intent.WARNING}
              icon="lab-test"
              interactive
              onClick={() => setTab("whatif")}
            >
              {scenario.length} simulated
            </Tag>
          )}
        </Navbar.Group>
      </Navbar>
      <div className="tabbar">
        <Tabs
          id="main"
          selectedTabId={tab}
          onChange={(t) => setTab(String(t))}
          large
        >
          <Tab id="dash" title="Dashboard" icon="dashboard" />
          <Tab id="pred" title="Predictions" icon="predictive-analysis" />
          <Tab id="whatif" title="What-If" icon="lab-test" />
          <Tab id="bodies" title="Award Bodies" icon="office" />
          <Tab id="films" title="Films" icon="film" />
          <Tab id="fest" title="Festivals" icon="globe" />
          <Tab id="method" title="Method" icon="function" />
        </Tabs>
      </div>
      {tab === "dash" && (
        <Dashboard results={results} settings={settings} go={setTab} />
      )}
      {tab === "pred" && (
        <Predictions
          results={results}
          base={RESULTS}
          settings={settings}
          addScenario={addScenario}
        />
      )}
      {tab === "whatif" && (
        <WhatIf
          results={results}
          base={RESULTS}
          settings={settings}
          scenario={scenario}
          addScenario={addScenario}
          removeScenario={(i) =>
            setScenario((s) => s.filter((_, j) => j !== i))
          }
          clearScenario={() => setScenario([])}
        />
      )}
      {tab === "bodies" && (
        <Bodies
          results={results}
          settings={settings}
          setWeight={(id, w) =>
            setSettings((s) => ({ ...s, weights: { ...s.weights, [id]: w } }))
          }
          resetWeights={() =>
            setSettings((s) => ({ ...s, weights: defaultSettings().weights }))
          }
        />
      )}
      {tab === "films" && <FilmsPage results={results} settings={settings} />}
      {tab === "fest" && <FestivalsPage results={results} />}
      {tab === "method" && (
        <Method
          settings={settings}
          setNomValue={(v) => setSettings((s) => ({ ...s, nomValue: v }))}
          setCross={(b) => setSettings((s) => ({ ...s, crossBlend: b }))}
        />
      )}
      <footer className="muted small">
        Sources: Gotham, NYFCC, NBR, LAFCA, AFI, Critics Choice, Golden Globes,
        Spirit Awards, Chicago, WAFCA, BIFA and London Critics' Circle
        announcements; Academy shortlists (Dec 15); festival juries; AwardsWatch
        regional critics tally. Predictions are estimates. Grouch is an
        independent fan project.
      </footer>
    </div>
  );
}
