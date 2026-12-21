// constants/ui.ts
// Shared colors, spacing and formatters for every screen.

export const PAGE_PADDING = 20;

export const COLORS = {
  background: "#F4F6FB",
  surface: "#FFFFFF",
  border: "rgba(15, 23, 42, 0.08)",
  borderStrong: "rgba(15, 23, 42, 0.15)",
  text: "#0F172A",
  muted: "#475569",
  subtle: "#64748B",
  input: "#F8FAFC",
  accent: "#22D3EE",
  ink: "#0B0E1A",
  violet: "#5B21B6",
  violetTint: "#EDE9FE",
  teal: "#0E7490",
  buy: "#047857",
  buyTint: "rgba(16, 185, 129, 0.15)",
  sell: "#BE123C",
  sellTint: "rgba(244, 63, 94, 0.12)",
  amber: "#B45309",
  amberTint: "rgba(245, 158, 11, 0.15)",
  cyanTint: "rgba(6, 182, 212, 0.15)",
  pink: "#BE185D",
  pinkTint: "rgba(236, 72, 153, 0.12)",
};

export const SHADOW = {
  shadowColor: "#0F172A",
  shadowOffset: { width: 0, height: 6 },
  shadowOpacity: 0.06,
  shadowRadius: 12,
  elevation: 2,
};

// Prices under $1 keep extra decimals so small coins don't show as $0.00
export const formatUsd = (value: number): string => {
  if (!Number.isFinite(value)) return "$0.00";
  const isSmall = Math.abs(value) > 0 && Math.abs(value) < 1;
  return (
    "$" +
    value.toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: isSmall ? 6 : 2,
    })
  );
};

export const formatQuantity = (value: number): string =>
  value.toLocaleString("en-US", { maximumFractionDigits: 8 });

export const formatCompact = (value: number): string => {
  if (!Number.isFinite(value)) return "N/A";
  const abs = Math.abs(value);
  if (abs >= 1e12) return (value / 1e12).toFixed(2) + "T";
  if (abs >= 1e9) return (value / 1e9).toFixed(2) + "B";
  if (abs >= 1e6) return (value / 1e6).toFixed(2) + "M";
  return value.toLocaleString("en-US", { maximumFractionDigits: 2 });
};

export const formatPercent = (value?: number | null): string =>
  typeof value === "number" && Number.isFinite(value)
    ? `${value >= 0 ? "+" : ""}${value.toFixed(2)}%`
    : "N/A";
