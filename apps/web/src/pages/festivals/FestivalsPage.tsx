import { Card, H4, H5, HTMLTable, Icon, Intent, Tag } from "@blueprintjs/core";
import { CatalogService, toEventId } from "@grouch/core";
import { OSCARS_SL } from "../../shared/award-events";
import { useService } from "../../di/ServicesProvider";
import { useEffectiveResults } from "../../di/use-scenario";

export function FestivalsPage() {
  const results = useEffectiveResults();
  const catalog = useService(CatalogService);
  return (
    <div className="page fest-grid">
      {catalog.festivals.map((f) => {
        const winnerEvent =
          f.body === undefined ? undefined : toEventId(f.body, "winners");
        const fr =
          winnerEvent === undefined
            ? []
            : results.filter((r) => r.event === winnerEvent);
        const pathFilms = [
          ...new Set(
            fr
              .filter((r) => r.type === "win" || r.type === "runner")
              .map((r) => r.film),
          ),
        ];
        const date = (winnerEvent && catalog.getEvent(winnerEvent)?.date) ?? "";
        return (
          <Card key={f.id}>
            <div className="fest-head">
              <H4>{f.name}</H4>
              <Tag minimal>{f.when}</Tag>
            </div>
            <div className="fest-top">
              <Icon icon="trophy" intent={Intent.WARNING} /> <b>{f.top}</b>
            </div>
            <p className="small">{f.blurb}</p>
            {fr.length > 0 && (
              <>
                <H5 className="mt">Prizes</H5>
                {fr.map((r, i) => (
                  <div key={i} className="res-row small">
                    <Tag
                      minimal
                      intent={
                        r.type === "win" ? Intent.SUCCESS : Intent.WARNING
                      }
                    >
                      {r.type === "win" ? "win" : "prize"}
                    </Tag>
                    <span>
                      {r.note ?? catalog.categoryLabel(r.cat)} —{" "}
                      {r.person ? `${r.person}, ` : ""}
                      <i>{catalog.getFilm(r.film)?.title}</i>
                    </span>
                  </div>
                ))}
                <H5 className="mt">Path since</H5>
                <HTMLTable compact className="full small">
                  <thead>
                    <tr>
                      <th>Film</th>
                      <th>Later wins</th>
                      <th>Later noms</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pathFilms.map((fid) => {
                      const later = results.filter(
                        (r) =>
                          r.film === fid &&
                          (catalog.getEvent(r.event)?.date ?? "") > date &&
                          r.event !== OSCARS_SL,
                      );
                      const sl = results.some(
                        (r) => r.film === fid && r.event === OSCARS_SL,
                      );
                      return (
                        <tr key={fid}>
                          <td>
                            {catalog.getFilm(fid)?.title}
                            {sl && (
                              <Tag
                                minimal
                                intent={Intent.PRIMARY}
                                className="ml"
                              >
                                shortlist
                              </Tag>
                            )}
                          </td>
                          <td>
                            {later.filter((r) => r.type === "win").length}
                          </td>
                          <td>
                            {later.filter((r) => r.type !== "win").length}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </HTMLTable>
              </>
            )}
          </Card>
        );
      })}
    </div>
  );
}
