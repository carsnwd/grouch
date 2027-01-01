import { Card, H4, Slider, Switch } from "@blueprintjs/core";
import { CONFIDENCE_CONFIG, SettingsService } from "@grouch/core";
import { useService } from "../../di/ServicesProvider";
import { useSettings } from "../../di/use-settings";
import { ConfidenceLevel } from "../../shared/ui/ConfidenceBadge";

export function MethodPage() {
  const settings = useSettings();
  const {
    setNomValue,
    setSnubValue,
    setCrossBlend,
    setTemperProbabilities,
    setStabilitySigma,
  } = useService(SettingsService);
  return (
    <div className="page narrow">
      <Card className="mb">
        <H4>Model settings</H4>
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
        <label className="small">
          Snub penalty: {settings.snubValue.toFixed(2)}
        </label>
        <Slider
          min={0}
          max={1}
          stepSize={0.05}
          value={settings.snubValue}
          onChange={setSnubValue}
          labelStepSize={0.25}
          handleHtmlProps={{ "aria-label": "Snub penalty" }}
        />
        <Switch
          className="mt"
          checked={settings.crossBlend}
          label="Cross-category lift"
          onChange={(e) => setCrossBlend(e.currentTarget.checked)}
        />
        <Switch
          className="mt"
          checked={settings.temperProbabilities}
          label="Temper odds when evidence is thin"
          onChange={(e) => setTemperProbabilities(e.currentTarget.checked)}
        />
        <label className="small">
          Weight sensitivity (σ): {settings.stabilitySigma.toFixed(2)}
        </label>
        <Slider
          min={0}
          max={CONFIDENCE_CONFIG.maxSigma}
          stepSize={0.05}
          labelStepSize={0.25}
          value={settings.stabilitySigma}
          onChange={setStabilitySigma}
          handleHtmlProps={{ "aria-label": "Weight sensitivity" }}
        />
        <p className="muted small">
          How much event weights vary in the stability check. Zero keeps them
          fixed.
        </p>
        <p className="muted small mt">
          Tier defaults: S industry guilds/BAFTA (4–10), A Critics Choice/Globes
          (7–8), B NYFCC/LAFCA/NBR (1.5–2) and AFI (6), C festivals and
          shortlists (1–6), D regional critics (0.25–0.35).
        </p>
      </Card>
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
            <b>Snubs.</b> Missing an announced Critics Choice, Globes, Actor
            Awards, PGA or DGA field costs a contender{" "}
            <i>event weight × snub penalty</i> in that category. It applies only
            to contenders who were eligible there, and never to awards still to
            come. Zero turns it off.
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
            to the Dec 15 shortlists. Documentaries can't compete at the Globes,
            for the Actor Awards or the Directors Guild feature award, and only
            the Oscars and Critics Choice consider them for Picture.
          </li>
        </ol>
        <p className="muted small">
          These are heuristic estimates, not a trained model. Most
          regional-critics data comes from the AwardsWatch critics tally, which
          lists only contenders with 2+ wins, so single wins from those
          tally-only groups aren't counted.
        </p>
      </Card>
      <Card>
        <H4>How confidence is measured</H4>
        <ol className="method">
          <li>
            <b>Evidence coverage.</b> For a category,{" "}
            <i>coverage = Σ reported w·rel / Σ scheduled w·rel</i> over the
            events that declare it. An event is reported once it is announced or
            has at least one matching real row; coverage is 0 when no weighted
            precursor is scheduled. Declarations match structurally, including
            split category aliases and a generic screenplay declaration covering
            either screenplay category, and each event counts once. Only direct
            declarations count — not cross-category lift or the cast proxy — and
            non-awarding events or a target's own show have zero relevance. The
            weights are the current ones and the relevance is body-level (for
            BAFTA, UK bodies ×1.6; for the Actor Awards, festivals ×0.6; for the
            Globes, festivals ×0.8), never the film-level adjustment. The real +
            simulated share is computed separately without double counting and
            is never used for tempering or the label. The Dashboard pools the
            weighted totals across all Oscar categories.
          </li>
          <li>
            <b>Stability.</b> Each category is re-scored{" "}
            {CONFIDENCE_CONFIG.draws} times with the real tempering fixed,
            multiplying every event weight by{" "}
            <i>w′ = w · exp(σZ), Z ∼ N(0, 1)</i> under a reproducible seed; a
            draw tie favors the first contender in central order. The leader's
            hold rate is the fraction of draws where it remains the top
            win-probability contender, and each contender's band is the
            interpolated 10th–90th percentiles of its win probability —
            sensitivity ranges, not calibrated intervals.
          </li>
          <li>
            <b>Decisiveness and gap.</b> Decisiveness is <i>1 − H(π)/log(n)</i>{" "}
            with <i>H(π) = −Σ π log π</i> over the central win probabilities (a
            singleton field is 1), and the gap is #1 minus #2. Both describe the
            field; neither feeds the label.
          </li>
          <li>
            <b>Label.</b> <ConfidenceLevel level="Low" /> when real coverage is
            under {Math.round(CONFIDENCE_CONFIG.lowCoverage * 100)}%, when there
            is no leader, or when the hold rate is under{" "}
            {Math.round(CONFIDENCE_CONFIG.lowHoldRate * 100)}%;{" "}
            <ConfidenceLevel level="High" /> when coverage is at least{" "}
            {Math.round(CONFIDENCE_CONFIG.highCoverage * 100)}% and the hold
            rate at least {Math.round(CONFIDENCE_CONFIG.highHoldRate * 100)}
            %; <ConfidenceLevel level="Medium" /> otherwise.
          </li>
          <li>
            <b>Tempering.</b> With the switch on, win odds are flattened when
            evidence is thin: <i>f = c₀ + (1−c₀) · coverage</i> with c₀ ={" "}
            {CONFIDENCE_CONFIG.coverageFloor}, <i>τ_eff = τ / f</i> for{" "}
            <i>τ = max(0.45, 0.2·max(top score, 0.5))</i>, and the nomination
            logistic scale becomes{" "}
            <i>max(0.35, 0.08·max(top score, 0.5)) / f</i>. The nomination curve
            is <i>1 / (1 + exp(−(score − threshold) / scale))</i>; its threshold
            is fitted on the open slots. On an underfilled field each score
            ratio <i>r = score/top</i> shrinks toward the mean as{" "}
            <i>m + f(r−m)</i> before <i>min(0.97, 0.55 + 0.45·adjusted)</i>.
            Fixed or locked nominations stay certain, as do locked winners. At
            full coverage the result is identical to the raw model, and
            switching it off compares exactly the prior model.
          </li>
        </ol>
      </Card>
    </div>
  );
}
