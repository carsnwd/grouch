import {
  Button,
  Callout,
  Card,
  HTMLSelect,
  HTMLTable,
  Intent,
  NonIdealState,
  Section,
  SectionCard,
  Tag,
} from "@blueprintjs/core";
import { useEffect, useState } from "react";
import {
  BODIES,
  RESULTS as base,
  bodyById,
  CATS,
  catLabel,
  filmById,
  type Result,
} from "../../data";
import {
  baseCat,
  keyOf,
  predict,
  TARGETS,
  type TargetCat,
  type TargetId,
  targetById,
} from "../../engine";
import { fmtDate, pct } from "../../shared/format";
import { useAppState } from "../../state/app-state";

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

export function WhatIfPage() {
  const {
    results,
    settings,
    scenario,
    addScenario,
    removeScenario,
    clearScenario,
  } = useAppState();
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
