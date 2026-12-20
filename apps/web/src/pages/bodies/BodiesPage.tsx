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
import {
  type AwardEvent,
  CatalogService,
  type Result,
  SettingsService,
  type Tier,
} from "@grouch/core";
import { useState } from "react";
import { useService } from "../../di/ServicesProvider";
import { useEffectiveResults } from "../../di/use-scenario";
import { useSettings } from "../../di/use-settings";
import { fmtDate } from "../../shared/format";
import { StatusTag } from "../../shared/ui/StatusTag";
import { Swatch } from "../../shared/ui/Swatch";

const tierIntent: Record<Tier, Intent> = {
  S: Intent.PRIMARY,
  A: Intent.WARNING,
  B: Intent.SUCCESS,
  C: Intent.NONE,
  D: Intent.NONE,
};

export function BodiesPage() {
  const results = useEffectiveResults();
  const settings = useSettings();
  const { setWeight, resetWeights } = useService(SettingsService);
  const catalog = useService(CatalogService);
  const [tier, setTier] = useState<string>("all");
  const [status, setStatus] = useState<string>("all");
  const [open, setOpen] = useState<AwardEvent | null>(null);
  const list = catalog.events
    .filter((e) => {
      const body = catalog.getBody(e.body);
      return (
        body !== undefined &&
        (tier === "all" || body.tier === tier) &&
        (status === "all" || catalog.bodyStatus(body) === status)
      );
    })
    .sort((a, b) => a.date.localeCompare(b.date));
  const counts = (id: string) => {
    const rs = results.filter((r) => r.event === id);
    return { w: rs.filter((r) => r.type === "win").length, n: rs.length };
  };
  const openBody = open ? catalog.getBody(open.body) : undefined;
  const bodyRes = open ? results.filter((r) => r.event === open.id) : [];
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
            ...Object.entries(catalog.tiers).map(([k, v]) => ({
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
        Drag a weight to change how much that event counts. Every prediction and
        total updates right away. Oscar and target-show entries have no weight
        for their own predictions.
      </Callout>
      <Card className="nopad scroll-x">
        <HTMLTable compact striped interactive className="full">
          <thead>
            <tr>
              <th>Event</th>
              <th>Date</th>
              <th>Status</th>
              <th className="hide-sm">Results</th>
              <th style={{ minWidth: 150 }}>Weight</th>
            </tr>
          </thead>
          <tbody>
            {list.map((e) => {
              const body = catalog.getBody(e.body);
              const c = counts(e.id);
              return (
                <tr key={e.id}>
                  <td onClick={() => setOpen(e)} className="clickable">
                    <div className="c-name">
                      <Swatch tier={body?.tier ?? "D"} />{" "}
                      {catalog.eventShortLabel(e)}
                    </div>
                    <div className="c-sub">{catalog.eventLabel(e)}</div>
                  </td>
                  <td className="nowrap small">{fmtDate(e.date)}</td>
                  <td>
                    {body && <StatusTag status={catalog.bodyStatus(body)} />}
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
                      handleHtmlProps={{
                        "aria-label": `${catalog.eventLabel(e)} weight`,
                      }}
                      value={settings.weights[e.id] ?? 0}
                      onChange={(v) => setWeight(e.id, v)}
                    />
                    <div className="small muted center">
                      {(settings.weights[e.id] ?? 0).toFixed(2)}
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
        title={open ? catalog.eventLabel(open) : ""}
        size="min(520px, 100%)"
        className={Classes.DARK}
        icon="trophy"
      >
        {open && (
          <div className={Classes.DRAWER_BODY}>
            <div className="drawer-pad">
              <p>
                {openBody && (
                  <>
                    <Tag intent={tierIntent[openBody.tier]} minimal>
                      Tier {openBody.tier} — {catalog.tiers[openBody.tier]}
                    </Tag>{" "}
                    <StatusTag status={catalog.bodyStatus(openBody)} />{" "}
                  </>
                )}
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
                  <H5>{catalog.categoryGroupLabel(rs[0].cat)}</H5>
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
                          <i>{catalog.getFilm(r.film)?.title}</i>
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
