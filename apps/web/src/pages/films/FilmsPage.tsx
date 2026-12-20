import {
  Card,
  H4,
  H5,
  HTMLTable,
  Intent,
  SegmentedControl,
  Tag,
} from "@blueprintjs/core";
import {
  CatalogService,
  type EventId,
  type FilmId,
  PredictionService,
} from "@grouch/core";
import { useMemo, useState } from "react";
import { OSCARS_SL } from "../../shared/award-events";
import { useService } from "../../di/ServicesProvider";
import { useEffectiveResults } from "../../di/use-scenario";
import { useSettings } from "../../di/use-settings";
import { ScoreLine, TierStackBar } from "../../shared/charts";

export function FilmsPage() {
  const results = useEffectiveResults();
  const settings = useSettings();
  const catalog = useService(CatalogService);
  const prediction = useService(PredictionService);
  const totals = useMemo(
    () => prediction.filmTotals(results, settings),
    [prediction, results, settings],
  );
  const [sel, setSel] = useState<FilmId | undefined>(totals[0]?.film);
  const [sort, setSort] = useState<"score" | "wins" | "noms">("score");
  const f = totals.find((t) => t.film === sel) ?? totals[0];
  const film = f ? catalog.getFilm(f.film) : undefined;
  const rs = results.filter((r) => r.film === f?.film && r.event !== OSCARS_SL);
  const sorted = [...totals].sort((a, b) => b[sort] - a[sort]).slice(0, 40);
  const sl = results.filter((r) => r.film === f?.film && r.event === OSCARS_SL);
  const eventShort = (id: EventId) => {
    const e = catalog.getEvent(id);
    return e ? catalog.eventShortLabel(e) : id;
  };

  return (
    <div className="page grid2 films">
      <Card className="nopad films-list-panel">
        <div className="filters pad">
          <SegmentedControl
            small
            value={sort}
            onValueChange={(v) => {
              if (v === "score" || v === "wins" || v === "noms") setSort(v);
            }}
            options={[
              { value: "score", label: "Weighted" },
              { value: "wins", label: "Wins" },
              { value: "noms", label: "Noms" },
            ]}
          />
        </div>
        <HTMLTable compact interactive striped className="full">
          <thead>
            <tr>
              <th>#</th>
              <th>Film</th>
              <th>W</th>
              <th>N</th>
              <th>Score</th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((t, i) => (
              <tr
                key={t.film}
                onClick={() => setSel(t.film)}
                className={t.film === f?.film ? "selrow" : ""}
              >
                <td className="muted">{i + 1}</td>
                <td>{t.title}</td>
                <td>{t.wins}</td>
                <td>{t.noms}</td>
                <td>{t.score.toFixed(1)}</td>
              </tr>
            ))}
          </tbody>
        </HTMLTable>
      </Card>
      {f && (
        <div className="films-detail">
          <Card className="mb">
            <H4>{f.title}</H4>
            <p className="muted small">
              {[
                film?.dist,
                film?.country,
                film?.fest && `Festival: ${film.fest}`,
              ]
                .filter(Boolean)
                .join(" · ")}
              {sl.length ? (
                <>
                  {" "}
                  ·{" "}
                  <Tag minimal intent={Intent.PRIMARY}>
                    Oscar shortlist:{" "}
                    {sl.map((r) => catalog.categoryLabel(r.cat)).join(", ")}
                  </Tag>
                </>
              ) : null}
            </p>
            <div className="kpis small-kpis">
              <div>
                <div className="kpi-v">{f.wins}</div>
                <div className="kpi-l">wins</div>
              </div>
              <div>
                <div className="kpi-v">{f.noms}</div>
                <div className="kpi-l">noms / mentions</div>
              </div>
              <div>
                <div className="kpi-v">{f.score.toFixed(1)}</div>
                <div className="kpi-l">weighted score</div>
              </div>
            </div>
            <H5>Score through the season</H5>
            <ScoreLine data={[...f.timeline]} />
            <H5>Where the score comes from</H5>
            <TierStackBar
              data={[{ name: "Score", ...f.byTier }]}
              height={110}
              tiers={catalog.tiers}
            />
          </Card>
          <Card>
            <H5>All recognition ({rs.length})</H5>
            <div className="scroll-y" style={{ maxHeight: 360 }}>
              {rs
                .sort((a, b) =>
                  (catalog.getEvent(a.event)?.date ?? "").localeCompare(
                    catalog.getEvent(b.event)?.date ?? "",
                  ),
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
                      {r.type}
                    </Tag>
                    <span>
                      <b>{eventShort(r.event)}</b> ·{" "}
                      {catalog.categoryLabel(
                        catalog.baseCategory(r.cat, r.film),
                      )}
                      {r.person ? ` — ${r.person}` : ""}
                      {r.note ? (
                        <span className="muted small"> · {r.note}</span>
                      ) : null}
                    </span>
                  </div>
                ))}
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
