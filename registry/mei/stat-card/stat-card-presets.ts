// Plain data (no "use client") so server code can read it too.
/** Ready-made cards. Any prop you pass to <StatCard preset=...> overrides the preset's value. */
export const statCardPresets = {
  "response-time": { label: "Response time", value: 1.2, decimals: 1, unit: "s", badge: "FAST", footnote: "300 ms faster than yesterday", tone: "iris", variant: "square" },
  "success-rate": { label: "Success rate", value: 98.9, decimals: 1, unit: "%", badge: "OPTIMAL", footnote: "4,945 of 5,000 runs succeeded", tone: "lime", variant: "wide" },
  "active-process": { label: "Active process", value: 9, total: 12, badge: "STABLE", footnote: "3 processes ready for the next task", tone: "ember", variant: "horizon" },
} as const;
export type StatCardPreset = keyof typeof statCardPresets;

