import React from "react";

/** Grouch mark: gold film reel with a frown. */
export function GrouchMark({
  size = 28,
  color = "#e3b53a",
}: {
  size?: number;
  color?: string;
}) {
  const id = React.useId().replace(/:/g, "");
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      aria-hidden="true"
      style={{ display: "block" }}
    >
      <defs>
        <mask id={`m${id}`}>
          <rect width="100" height="100" fill="#fff" />
          <circle cx="50" cy="24" r="10.5" fill="#000" />
          <circle cx="27.5" cy="41" r="9.5" fill="#000" />
          <circle cx="72.5" cy="41" r="9.5" fill="#000" />
          <path
            d="M29 79 Q50 49 71 79"
            stroke="#000"
            strokeWidth="11.5"
            strokeLinecap="round"
            fill="none"
          />
        </mask>
      </defs>
      <circle cx="50" cy="50" r="48" fill={color} mask={`url(#m${id})`} />
    </svg>
  );
}

/** "gr●uch" wordmark with the mark standing in for the o. */
export function GrouchWordmark({ height = 26 }: { height?: number }) {
  return (
    <span className="wordmark" style={{ fontSize: height }} aria-label="grouch">
      gr
      <span className="wordmark-o">
        <GrouchMark size={height * 0.78} />
      </span>
      uch
    </span>
  );
}
