import type { Tier } from "@grouch/core";
import { TIER_COLOR } from "../charts";

export function Swatch({ tier }: { tier: Tier }) {
  return <span className="swatch" style={{ background: TIER_COLOR[tier] }} />;
}
