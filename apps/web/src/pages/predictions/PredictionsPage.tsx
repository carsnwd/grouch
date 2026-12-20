import {
  Button,
  Card,
  H5,
  HTMLSelect,
  HTMLTable,
  Intent,
  SegmentedControl,
} from "@blueprintjs/core";
import {
  CatalogService,
  type Prediction,
  PredictionService,
  type Result,
  ResultsService,
  ScenarioService,
  type TargetId,
} from "@grouch/core";
import { useEffect, useMemo, useRef, useState } from "react";
import { useService } from "../../di/ServicesProvider";
import { useEffectiveResults, useScenario } from "../../di/use-scenario";
import { useSettings } from "../../di/use-settings";
import { ProbBar } from "../../shared/charts";
import { ContenderPicker } from "../../shared/ui/ContenderPicker";
import { ContenderTitle } from "../../shared/ui/ContenderTitle";
import { MiniBar } from "../../shared/ui/MiniBar";
import "./predictions.css";

export function PredictionsPage() {
  const results = useEffectiveResults();
  // Subscribe so the page re-renders when the scenario snapshot changes;
  // `has()` below reads service state outside React's tracked snapshot.
  useScenario();
  const { add, removeByMatch, has } = useService(ScenarioService);
  const settings = useSettings();
  const prediction = useService(PredictionService);
  const catalog = useService(CatalogService);
  const resultsService = useService(ResultsService);
  const base = resultsService.all;
  const [tid, setTid] = useState<TargetId>("oscars");
  const target = prediction.getTarget(tid);
  const [cid, setCid] = useState<string>(target.cats[0].id);
  useEffect(() => {
    if (!target.cats.find((c) => c.id === cid)) setCid(target.cats[0].id);
  }, [tid]);
  const tc = target.cats.find((c) => c.id === cid) ?? target.cats[0];
  const preds = useMemo(
    () => prediction.topPredictions(tid, tc, results, settings),
    [prediction, tid, tc, results, settings],
  );
  const basePreds = useMemo(
    () =>
      Object.fromEntries(
        prediction.predict(tid, tc, base, settings).map((p) => [p.key, p]),
      ),
    [prediction, tid, tc, base, settings],
  );
  const winLeaders = [...preds].sort((a, b) => b.winP - a.winP);
  const leader = winLeaders[0];
  const chart = winLeaders.slice(0, 8).map((p) => ({
    name: p.label.length > 20 ? p.label.slice(0, 19) + "…" : p.label,
    win: p.winP * 100,
  }));
  const fixed = tc.fixedFrom !== undefined;
  const isPerson = catalog.categories.find((c) => c.id === tc.base)?.person;

  const getLock = (
    p: Pick<Prediction, "film" | "person">,
    type: "nom" | "win",
    event: Result["event"],
  ): Result => ({
    event,
    cat: tc.id,
    type,
    film: p.film,
    person: isPerson ? p.person : undefined,
  });
  const toggleLock = (row: Result, locked: boolean) => {
    if (locked) removeByMatch(row);
    else add(row);
  };
  const getLocks = (p: Pick<Prediction, "film" | "person">) => {
    const nom =
      !fixed && target.nomEvent
        ? getLock(p, "nom", target.nomEvent)
        : undefined;
    const win = getLock(p, "win", target.winEvent);
    return {
      nom,
      win,
      nomLocked: nom !== undefined && has(nom),
      winLocked: has(win),
    };
  };
  const renderLockActions = (
    p: Pick<Prediction, "film" | "person">,
    showText = false,
  ) => {
    const { nom, win, nomLocked, winLocked } = getLocks(p);
    const nomActive = nomLocked || winLocked;
    const nominationViaWin = winLocked ? "Nominated via win lock" : undefined;
    return (
      <>
        {nom && (
          <span title={nominationViaWin}>
            <Button
              small
              variant={nomActive ? "solid" : "minimal"}
              active={nomActive}
              intent={nomActive ? Intent.SUCCESS : Intent.NONE}
              disabled={winLocked}
              icon="tick"
              aria-label={showText ? undefined : "Lock as nominee"}
              aria-pressed={nomActive}
              aria-description={nominationViaWin}
              title={
                winLocked
                  ? undefined
                  : nomLocked
                    ? "Unlock nomination"
                    : "Lock as nominee"
              }
              text={
                showText
                  ? winLocked
                    ? "Nominee via winner"
                    : nomLocked
                      ? "Unlock nominee"
                      : "Lock nominee"
                  : undefined
              }
              onClick={() => toggleLock(nom, nomLocked)}
            />
          </span>
        )}
        <Button
          small
          variant={winLocked ? "solid" : "minimal"}
          active={winLocked}
          intent={winLocked ? Intent.PRIMARY : Intent.NONE}
          icon="crown"
          aria-label={showText ? undefined : "Lock as winner"}
          aria-pressed={winLocked}
          title={winLocked ? "Unlock winner" : "Lock as winner"}
          text={
            showText ? (winLocked ? "Unlock winner" : "Lock winner") : undefined
          }
          onClick={() => toggleLock(win, winLocked)}
        />
      </>
    );
  };

  const pool = useMemo(
    () => prediction.contenderPool(tid, tc, results, { settings }),
    [prediction, tid, tc, results, settings],
  );
  const [pickedKey, setPickedKey] = useState<string>();
  const picked = pool.find((p) => p.key === pickedKey) ?? null;
  const lockActionsRef = useRef<HTMLFieldSetElement>(null);
  useEffect(() => {
    setPickedKey(undefined);
  }, [tid, tc.id]);
  function focusLockAction() {
    lockActionsRef.current
      ?.querySelector<HTMLButtonElement>("button:not(:disabled)")
      ?.focus();
  }
  useEffect(() => {
    if (pickedKey) focusLockAction();
  }, [pickedKey]);

  const targetOptions = prediction.targets.map((t) => ({
    value: t.id,
    label: t.shortName,
  }));
  const selectTarget = (value: string) => {
    const next = targetOptions.find((option) => option.value === value);
    if (next) setTid(next.value);
  };

  return (
    <div className="page">
      <div className="filters">
        <div className="prediction-target-segments">
          <SegmentedControl
            aria-label="Award target"
            value={tid}
            onValueChange={selectTarget}
            options={targetOptions}
          />
        </div>
        <div className="prediction-target-select">
          <HTMLSelect
            aria-label="Award target"
            fill
            value={tid}
            onChange={(e) => selectTarget(e.currentTarget.value)}
            options={targetOptions}
          />
        </div>
        <HTMLSelect
          aria-label="Award category"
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
        <div className="prediction-table-column">
          <div className="prediction-picker">
            <ContenderPicker
              key={`${tid}:${tc.id}`}
              items={pool}
              selected={picked}
              onSelect={(item) => {
                if (item.key === pickedKey) focusLockAction();
                else setPickedKey(item.key);
              }}
              placeholder="Find a contender to lock…"
              lockStatus={(item) => {
                const { nomLocked, winLocked } = getLocks(item);
                return winLocked
                  ? "Locked winner"
                  : nomLocked
                    ? "Locked nominee"
                    : undefined;
              }}
            />
            {picked && (
              <fieldset
                aria-label="Selected contender locks"
                ref={lockActionsRef}
                className="prediction-picker-actions prediction-locks"
              >
                {renderLockActions(picked, true)}
              </fieldset>
            )}
          </div>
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
                          title={catalog.getFilm(p.film)?.title ?? p.film}
                        />
                      </td>
                      {!fixed && (
                        <td className="prediction-odds">
                          <MiniBar v={p.nomP} intent="nom" />
                        </td>
                      )}
                      <td className="prediction-odds">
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
                      <td className="prediction-locks nowrap">
                        {renderLockActions(p)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </HTMLTable>
          </Card>
        </div>
        <Card>
          <H5>Win probability — {tc.label}</H5>
          <ProbBar data={chart} height={Math.max(180, chart.length * 34)} />
          {leader && (
            <div className="small muted mt">
              <b>Why {leader.label} leads:</b>{" "}
              {leader.sources
                .filter((s) => s.type === "win")
                .map((s) => {
                  const e = catalog.getEvent(s.event);
                  return e ? catalog.eventShortLabel(e) : s.event;
                })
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
