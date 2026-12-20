import {
  Button,
  HTMLTable,
  Section,
  SectionCard,
  Tag,
} from "@blueprintjs/core";
import {
  CalendarService,
  CatalogService,
  PredictionService,
} from "@grouch/core";
import { useMemo } from "react";
import { useService } from "../../di/ServicesProvider";
import { useConfidence } from "../../di/use-confidence";
import { useEffectiveResults } from "../../di/use-scenario";
import { useSettings } from "../../di/use-settings";
import { TierStackBar } from "../../shared/charts";
import { fmtDate, pct } from "../../shared/format";
import { ConfidenceBadge } from "../../shared/ui/ConfidenceBadge";
import { ContenderTitle } from "../../shared/ui/ContenderTitle";
import { MiniBar } from "../../shared/ui/MiniBar";
import { useTabNavigation } from "../../state/tab-navigation";
import "./dashboard.css";

export function DashboardPage() {
  const results = useEffectiveResults();
  const settings = useSettings();
  const { go, openPrediction } = useTabNavigation();
  const catalog = useService(CatalogService);
  const prediction = useService(PredictionService);
  const calendar = useService(CalendarService);
  const totals = useMemo(
    () => prediction.filmTotals(results, settings),
    [prediction, results, settings],
  );
  const top = totals.slice(0, 10).map((f) => ({
    name: f.title.length > 20 ? f.title.slice(0, 19) + "…" : f.title,
    ...f.byTier,
  }));
  const upcoming = calendar.upcoming().slice(0, 8);
  const oscar = prediction.getTarget("oscars");
  const confidence = useConfidence("oscars", oscar.cats, results, settings);
  const seasonCoverage = prediction.seasonCoverage("oscars", settings);

  return (
    <div className="page">
      <Section title="Oscar season evidence" icon="shield" compact>
        <SectionCard>
          <div className="season-evidence">
            <progress
              aria-label="Oscar season evidence"
              value={seasonCoverage}
              max={1}
            />
            <span className="season-evidence-pct">
              {Math.round(seasonCoverage * 100)}%
            </span>
          </div>
          <p className="muted small">
            Weighted precursor evidence reported across Oscar categories.
          </p>
        </SectionCard>
      </Section>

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
          <HTMLTable
            compact
            striped
            interactive
            className="full frontrunners-table"
          >
            <thead>
              <tr>
                <th>Category</th>
                <th>Frontrunner</th>
                <th>Win</th>
                <th>Confidence</th>
                <th className="hide-sm">Next</th>
              </tr>
            </thead>
            <tbody>
              {oscar.cats.map((tc) => {
                const p = [
                  ...prediction.predict("oscars", tc, results, settings),
                ].sort((a, b) => b.winP - a.winP);
                const leader = p[0];
                const openCategory = () => openPrediction("oscars", tc.id);
                return (
                  <tr key={tc.id} onClick={openCategory}>
                    <td>
                      <button
                        type="button"
                        className="frontrunner-category"
                        onClick={(event) => {
                          event.stopPropagation();
                          openCategory();
                        }}
                      >
                        {tc.label}
                      </button>
                    </td>
                    <td>
                      {leader ? (
                        <ContenderTitle
                          person={leader.person}
                          title={
                            catalog.getFilm(leader.film)?.title ?? leader.film
                          }
                        />
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className="win-cell">
                      <MiniBar v={p[0]?.winP ?? 0} />
                    </td>
                    <td>
                      <ConfidenceBadge
                        compact
                        coverage={prediction.coverage(
                          "oscars",
                          tc,
                          results,
                          settings,
                        )}
                        confidence={confidence?.get(tc.id)}
                      />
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
            <TierStackBar data={top} height={340} tiers={catalog.tiers} />
            <p className="muted small">
              Each result counts as event weight × result value (win 1,
              runner-up 0.5, list mention 0.4, nomination {settings.nomValue}).
              Segments show which tier of awards the score came from.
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
                    <td className="muted small nowrap">
                      {calendar.daysUntil(u.date)}d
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
