import { pct } from "../format";

export function MiniBar({
  v,
  intent = "win",
}: {
  v: number;
  intent?: "win" | "nom";
}) {
  return (
    <div className="minibar-wrap" title={pct(v)}>
      <div className="minibar">
        <div
          className={`minibar-fill ${intent}`}
          style={{ width: `${Math.max(0, Math.min(1, v)) * 100}%` }}
        />
      </div>
      <span className="minibar-label">{pct(v)}</span>
    </div>
  );
}
