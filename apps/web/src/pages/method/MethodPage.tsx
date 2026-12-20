import { Card, H4, H5, Slider, Switch } from "@blueprintjs/core";
import { SettingsService } from "@grouch/core";
import { useService } from "../../di/ServicesProvider";
import { useSettings } from "../../di/use-settings";

export function MethodPage() {
  const settings = useSettings();
  const { setNomValue, setCrossBlend } = useService(SettingsService);
  return (
    <div className="page narrow">
      <Card className="mb">
        <H4>How the odds are built</H4>
        <ol className="method">
          <li>
            <b>Score.</b> Each contender's score is the sum over every result of{" "}
            <i>event weight × result value</i>. A win counts 1, a runner-up 0.5
            and a list mention (AFI, NBR Top 10, shortlists) 0.4. A nomination
            counts as set below.
          </li>
          <li>
            <b>Target relevance.</b> For BAFTA, UK bodies (London Critics, BIFA)
            count ×1.6 and British films ×1.25. Festivals count less for the
            Actor Awards (×0.6) and the Globes (×0.8). A show's own results
            never count toward predicting that show.
          </li>
          <li>
            <b>Cross-category lift.</b> Picture gets 12% of a film's director,
            acting and screenplay strength. Director gets 20% of picture
            strength.
          </li>
          <li>
            <b>Nominations.</b> A logistic curve is fitted to each category's
            scores. Its threshold is set so the expected number of nominees
            equals the open slots (10 for Best Picture, 5–6 elsewhere). Where
            the field is already announced (the Globes), it's used as is.
          </li>
          <li>
            <b>Winners.</b> Nomination probability × e
            <sup>(score − leader)/τ</sup>, normalized so each category sums to
            100%. Locked winners take 100%.
          </li>
          <li>
            <b>Eligibility.</b> Oscar International and Documentary are limited
            to the Dec 15 shortlists. The Actor Awards cast category excludes
            documentaries.
          </li>
        </ol>
        <p className="muted small">
          These are heuristic estimates, not a trained model. The
          regional-critics data comes from the AwardsWatch critics tally, which
          lists only contenders with 2+ wins, so single wins from those groups
          aren't counted.
        </p>
      </Card>
      <Card>
        <H5>Model settings</H5>
        <label className="small">
          Nomination value: {settings.nomValue.toFixed(2)}
        </label>
        <Slider
          min={0}
          max={1}
          stepSize={0.05}
          value={settings.nomValue}
          onChange={setNomValue}
          labelStepSize={0.25}
        />
        <Switch
          className="mt"
          checked={settings.crossBlend}
          label="Cross-category lift"
          onChange={(e) => setCrossBlend(e.currentTarget.checked)}
        />
        <p className="muted small mt">
          Tier defaults: S industry guilds/BAFTA (6–10), A Critics Choice/Globes
          (4.5–5), B NYFCC/LAFCA/NBR/AFI (2.5–3.5), C festivals and shortlists
          (1.5–3.5), D regional critics (0.75–1.5).
        </p>
      </Card>
    </div>
  );
}
