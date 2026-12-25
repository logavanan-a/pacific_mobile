export const COLORS = {
  page: "#f4f3f1",
  surface: "#ffffff",
  surfaceAlt: "#faf9f7",
  ink: "#121212",
  inkSoft: "#242323",
  muted: "#6b6863",
  subtle: "#8c8780",
  border: "#e4e0d8",
  borderStrong: "#d6d0c7",
  orange: "#eb9a3c",
  orangeDark: "#a65308",
  orangeBg: "#fff1df",
  green: "#216e39",
  greenBg: "#edf8f0",
  red: "#c52f3b",
  redBg: "#fef0f1",
  gold: "#ffc477",
};

export function formatInr(amount: number | string): string {
  const num = typeof amount === "number" ? amount : Number(amount);
  if (!Number.isFinite(num)) return "₹0";
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  })
    .format(num)
    .replace(/\.00$/, "");
}

export function formatDate(iso?: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}
