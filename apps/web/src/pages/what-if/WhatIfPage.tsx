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
import {
  CatalogService,
  type CategoryId,
  PredictionService,
  ResultsService,
  ScenarioService,
} from "@grouch/core";
import { useEffect, useMemo, useRef, useState } from "react";
import { useService } from "../../di/ServicesProvider";
import { useConfidence } from "../../di/use-confidence";
import { useEffectiveResults, useScenario } from "../../di/use-scenario";
import { useSettings } from "../../di/use-settings";
import { fmtDate, pct } from "../../shared/format";
import { ConfidenceLevel } from "../../shared/ui/ConfidenceBadge";
import { ContenderPicker } from "../../shared/ui/ContenderPicker";
import "./what-if.css";

export function WhatIfPage() {
  const results = useEffectiveResults();
  const scenario = useScenario();
  const { add, remove, clear, has } = useService(ScenarioService);
  const settings = useSettings();
  const prediction = useService(PredictionService);
  const catalog = useService(CatalogService);
  const resultsService = useService(ResultsService);
  const base = resultsService.all;
  const hasScenario = results !== base;

  const events = catalog.events
    .filter((e) => e.status === "upcoming")
    .sort((a, b) => a.date.localeCompare(b.date));
  const [ev, setEv] = useState<string>(events[0]?.id ?? "");
  const event = events.find((e) => e.id === ev) ?? events[0];
  const gg = prediction.getTarget("gg");
  const sag = prediction.getTarget("sag");
  const oscars = prediction.getTarget("oscars");
  const scenarioConfidence = useConfidence(
    "oscars",
    oscars.cats,
    results,
    settings,
  );
  const baseConfidence = useConfidence(
    "oscars",
    oscars.cats,
    base,
    settings,
    hasScenario,
  );
  const target = prediction.targets.find(
    (t) => t.nomEvent === event?.id || t.winEvent === event?.id,
  );
  const catOpts =
    event === undefined
      ? []
      : (target?.cats.map((c) => c.id) ?? event.cats).map((id) => ({
          value: id,
          label:
            target?.cats.find((c) => c.id === id)?.label ??
            catalog.categoryLabel(id),
        }));
  const [cat, setCat] = useState<CategoryId | undefined>(catOpts[0]?.value);
  useEffect(() => setCat(catOpts[0]?.value), [ev]);
  const type: "win" | "nom" = event?.kind === "nominations" ? "nom" : "win";
  const pool = useMemo(
    () =>
      event && cat
        ? prediction.eventContenderPool(event.id, cat, results, settings)
        : [],
    [prediction, event?.id, cat, results, settings],
  );
  const [pickedKey, setPickedKey] = useState<string>();
  const picked = pool.find((p) => p.key === pickedKey) ?? null;
  useEffect(() => setPickedKey(undefined), [ev, cat]);
  const addRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (pickedKey) addRef.current?.focus();
  }, [pickedKey]);

  const addPick = () => {
    if (!picked || cat === undefined || event === undefined) return;
    add({
      event: event.id,
      cat,
      type,
      film: picked.film,
      person: picked.person,
    });
  };

  // Impact on Oscars
  const impact = oscars.cats.map((c) => {
    const now = [...prediction.predict("oscars", c, results, settings)].sort(
      (a, b) => b.winP - a.winP,
    );
    const was = Object.fromEntries(
      prediction.predict("oscars", c, base, settings).map((p) => [p.key, p]),
    );
    const wasTop = [...prediction.predict("oscars", c, base, settings)].sort(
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
        winner. The simulated result feeds every model at that event's weight.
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
              options={events.map((e) => ({
                value: e.id,
                label: `${fmtDate(e.date)} · ${catalog.eventShortLabel(e)}`,
              }))}
            />
          </label>
          <label>
            Category
            <HTMLSelect
              fill
              value={cat}
              onChange={(e) => {
                const o = catOpts.find(
                  (o) => o.value === e.currentTarget.value,
                );
                if (o) setCat(o.value);
              }}
              options={catOpts}
            />
          </label>
          <div className="whatif-contender-field">
            <label htmlFor="whatif-contender">
              {type === "nom" ? "Nominee" : "Winner"}
            </label>
            <ContenderPicker
              key={`${event?.id}:${cat}`}
              items={pool}
              selected={picked}
              onSelect={(item) => {
                if (item.key === pickedKey) addRef.current?.focus();
                else setPickedKey(item.key);
              }}
              placeholder={
                type === "nom" ? "Search nominees…" : "Search winners…"
              }
              inputId="whatif-contender"
              lockStatus={(item) =>
                event !== undefined &&
                cat !== undefined &&
                has({
                  event: event.id,
                  cat,
                  type,
                  film: item.film,
                  person: item.person,
                })
                  ? type === "nom"
                    ? "Locked nominee"
                    : "Locked winner"
                  : undefined
              }
            />
          </div>
          <Button
            intent={Intent.PRIMARY}
            icon="add"
            text={type === "nom" ? "Add nomination" : "Add win"}
            onClick={addPick}
            disabled={!picked || cat === undefined}
            ref={addRef}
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
                onClick={clear}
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
                  <b>
                    {(() => {
                      const e = catalog.getEvent(r.event);
                      return e ? catalog.eventShortLabel(e) : r.event;
                    })()}
                  </b>{" "}
                  ·{" "}
                  {r.event === gg.winEvent
                    ? gg.cats.find((c) => c.id === r.cat)?.label
                    : r.event === sag.nomEvent || r.event === sag.winEvent
                      ? sag.cats.find((c) => c.id === r.cat)?.label
                      : catalog.categoryLabel(r.cat)}{" "}
                  — {r.person ? `${r.person}, ` : ""}
                  <i>{catalog.getFilm(r.film)?.title}</i>
                </span>
                <Button
                  small
                  minimal
                  icon="cross"
                  aria-label="Remove simulated result"
                  onClick={() => remove(i)}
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
                  <th>Confidence</th>
                </tr>
              </thead>
              <tbody>
                {impact.map(({ c, now, wasTop, movers }) => {
                  const after = scenarioConfidence?.get(c.id);
                  const before = hasScenario
                    ? baseConfidence?.get(c.id)
                    : after;
                  const cov = prediction.coverage(
                    "oscars",
                    c,
                    results,
                    settings,
                  );
                  const holdDelta =
                    after?.holdRate != null && before?.holdRate != null
                      ? Math.round((after.holdRate - before.holdRate) * 100)
                      : null;
                  return (
                    <tr key={c.id}>
                      <td className="muted small">{c.label}</td>
                      <td>
                        {now?.label}{" "}
                        <span className="muted small">
                          {pct(now?.winP ?? 0)}
                        </span>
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
                      <td className="small whatif-confidence">
                        {after === undefined ||
                        (hasScenario && before === undefined) ? (
                          <span className="muted">Calculating…</span>
                        ) : !hasScenario ? (
                          <ConfidenceLevel level={after.label} />
                        ) : (
                          <>
                            <div>
                              {before && before.label !== after.label && (
                                <>
                                  <ConfidenceLevel level={before.label} />
                                  {" → "}
                                </>
                              )}
                              <ConfidenceLevel level={after.label} />
                            </div>
                            <div className="muted">
                              {holdDelta === null
                                ? "Leader hold unavailable"
                                : holdDelta === 0
                                  ? "Leader hold unchanged"
                                  : `Leader hold ${holdDelta > 0 ? "+" : ""}${holdDelta} pp`}
                            </div>
                            {cov.withSimulated !== cov.real && (
                              <div className="muted">
                                Real {pct(cov.real)} · Real + simulated{" "}
                                {pct(cov.withSimulated)}
                              </div>
                            )}
                          </>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </HTMLTable>
            <p className="muted small whatif-confidence-note">
              Confidence compares leader hold and uncertainty under your
              simulated picks; real evidence and its tempering do not change.
            </p>
          </SectionCard>
        </Section>
      </div>
    </div>
  );
}
