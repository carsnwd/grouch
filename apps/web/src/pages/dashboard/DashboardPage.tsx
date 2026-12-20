import {
  Button,
  Card,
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
import { useEffectiveResults } from "../../di/use-scenario";
import { useSettings } from "../../di/use-settings";
import { TierStackBar } from "../../shared/charts";
import { fmtDate, pct } from "../../shared/format";
import { ContenderTitle } from "../../shared/ui/ContenderTitle";
import { MiniBar } from "../../shared/ui/MiniBar";
import { useTabNavigation } from "../../state/tab-navigation";

export function DashboardPage() {
  const results = useEffectiveResults();
  const settings = useSettings();
  const { go } = useTabNavigation();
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
  const announced = catalog.bodies.filter(
    (body) => catalog.bodyStatus(body) !== "upcoming",
  ).length;
  const upcoming = calendar.upcoming().slice(0, 8);
  const oscar = prediction.getTarget("oscars");
  const nominationDate =
    oscar.nomEvent && catalog.getEvent(oscar.nomEvent)?.date;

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
          <div className="kpi-v">
            {nominationDate ? calendar.daysUntil(nominationDate) : null}
          </div>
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
                const p = [
                  ...prediction.predict("oscars", tc, results, settings),
                ].sort((a, b) => b.winP - a.winP);
                const leader = p[0];
                return (
                  <tr key={tc.id}>
                    <td className="muted">{tc.label}</td>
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
