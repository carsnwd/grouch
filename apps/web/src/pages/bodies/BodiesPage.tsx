import {
  Button,
  Callout,
  Card,
  Classes,
  Drawer,
  H5,
  HTMLSelect,
  HTMLTable,
  Intent,
  NonIdealState,
  Slider,
  Tag,
} from "@blueprintjs/core";
import { categoryIdSchema } from "@grouch/core";
import { useState } from "react";
import {
  BODIES,
  type Body,
  catLabel,
  filmById,
  type Result,
  TIERS,
  type Tier,
} from "../../data";
import { fmtDate } from "../../shared/format";
import { StatusTag } from "../../shared/ui/StatusTag";
import { Swatch } from "../../shared/ui/Swatch";
import { useAppState } from "../../state/app-state";

const tierIntent: Record<Tier, Intent> = {
  S: Intent.PRIMARY,
  A: Intent.WARNING,
  B: Intent.SUCCESS,
  C: Intent.NONE,
  D: Intent.NONE,
};

export function BodiesPage() {
  const { results, settings, setWeight, resetWeights } = useAppState();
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
                    {catLabel(
                      categoryIdSchema.parse(cat.replace(/_d$|_mc$/, "")),
                    ) +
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
