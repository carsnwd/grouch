import {
  Button,
  Card,
  H5,
  HTMLSelect,
  HTMLTable,
  Intent,
  SegmentedControl,
  Tag,
} from "@blueprintjs/core";
import { useEffect, useMemo, useState } from "react";
import { RESULTS as base, bodyById, CATS, filmById } from "../../data";
import {
  type Prediction,
  predict,
  TARGETS,
  type TargetId,
  targetById,
} from "../../engine";
import { ProbBar } from "../../shared/charts";
import { ContenderTitle } from "../../shared/ui/ContenderTitle";
import { MiniBar } from "../../shared/ui/MiniBar";
import { useAppState } from "../../state/app-state";

export function PredictionsPage() {
  const { results, settings, addScenario } = useAppState();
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
