import { Popover } from "@blueprintjs/core";
import {
  CatalogService,
  type ConfidenceLabel,
  type EvidenceCoverage,
  type PredictionConfidence,
} from "@grouch/core";
import { useId, useState } from "react";
import { useService } from "../../di/ServicesProvider";
import { pct } from "../format";
import "./confidence-badge.css";

/** Standalone colored label, e.g. inline legend or a before/after arrow. */
export function ConfidenceLevel({ level }: { level: ConfidenceLabel }) {
  return (
    <span className="confidence-level" data-confidence={level}>
      {level}
    </span>
  );
}

/** Evidence/stability pill. The full badge is a button whose controlled
 *  popover opens on hover, focus or tap and lists the pending evidence;
 *  the compact form is a passive label for table rows that already navigate. */
export function ConfidenceBadge({
  coverage,
  confidence,
  compact = false,
}: {
  coverage: EvidenceCoverage;
  confidence?: PredictionConfidence;
  compact?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const detailsId = useId();
  const catalog = useService(CatalogService);
  const label = confidence?.label ?? "Calculating";
  const realPct = Math.round(coverage.real * 100);
  const noDenominator = coverage.scheduledWeight === 0;

  if (compact) {
    return (
      <span
        className="confidence-badge confidence-badge-compact"
        data-confidence={confidence?.label}
      >
        {label} · {realPct}%
      </span>
    );
  }

  const text = noDenominator
    ? `${label} · No weighted precursors`
    : `${label} · ${realPct}% of evidence in`;

  const details = (
    <div id={detailsId} className="confidence-details">
      {noDenominator ? (
        <p>
          No weighted precursor event declares this category, so thin evidence
          is expected and the label stays Low.
        </p>
      ) : (
        <>
          <p>
            {realPct}% of the scheduled evidence weight is in.
            {coverage.withSimulated !== coverage.real && (
              <> Real + simulated: {pct(coverage.withSimulated)}.</>
            )}
          </p>
          {confidence?.holdRate != null && (
            <p>
              The leader remains the top win-probability contender in{" "}
              {Math.round(confidence.holdRate * 100)}% of weight perturbations.
            </p>
          )}
          {coverage.pending.length ? (
            <>
              <p>
                <b>Still to come</b>
              </p>
              <ul>
                {coverage.pending.map((e) => (
                  <li key={e.id}>{catalog.eventLabel(e)}</li>
                ))}
              </ul>
            </>
          ) : (
            <p>All scheduled evidence is in.</p>
          )}
        </>
      )}
    </div>
  );

  return (
    <Popover
      interactionKind="hover"
      isOpen={open}
      onInteraction={setOpen}
      placement="bottom-start"
      content={details}
      renderTarget={({ isOpen, ...targetProps }) => (
        <button
          type="button"
          {...targetProps}
          aria-expanded={isOpen}
          aria-controls={isOpen ? detailsId : undefined}
          aria-describedby={isOpen ? detailsId : undefined}
          data-confidence={confidence?.label}
          className={
            targetProps.className
              ? `confidence-badge ${targetProps.className}`
              : "confidence-badge"
          }
          onClick={(e) => {
            targetProps.onClick?.(e);
            // Fallback for platforms where a tap doesn't open on focus.
            setOpen(true);
          }}
          onKeyDown={(e) => {
            targetProps.onKeyDown?.(e);
            if (e.key === "Escape" && isOpen) {
              e.preventDefault();
              setOpen(false);
            }
          }}
        >
          {text}
        </button>
      )}
    />
  );
}
