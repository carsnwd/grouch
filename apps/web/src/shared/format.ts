export const pct = (x: number) =>
  `${(x * 100).toFixed(x > 0.995 || x < 0.005 ? 0 : x < 0.1 ? 1 : 0)}%`;
export const fmtDate = (d: string) =>
  new Date(d + "T12:00:00").toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: d.startsWith("2027") ? "numeric" : undefined,
  });
