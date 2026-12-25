import { createContext, useContext } from "react";
import { useWindowDimensions } from "react-native";

/** App sets this to the real content width (e.g. inside the desktop phone frame). */
export const ViewportWidthContext = createContext<number | null>(null);

/**
 * Responsive rules shared with pacific_web (clothing grid in src/app/globals.css).
 * Keep both sides in sync:
 *   web  max-width 760px            -> phone   (2 columns)
 *   web  761px - 1050px             -> tablet  (3 columns)
 *   web  above 1050px               -> desktop (4 columns)
 */
export const BREAKPOINTS = { phone: 760, tablet: 1050 } as const;
export const MAX_CONTENT_WIDTH = 1280;

export type Breakpoint = "phone" | "tablet" | "desktop";

export function breakpointFor(width: number): Breakpoint {
  if (width <= BREAKPOINTS.phone) return "phone";
  if (width <= BREAKPOINTS.tablet) return "tablet";
  return "desktop";
}

export function useResponsive() {
  const win = useWindowDimensions();
  const override = useContext(ViewportWidthContext);
  const width = override ?? win.width;
  const height = win.height;
  const bp = breakpointFor(width);
  const columns = bp === "phone" ? 2 : bp === "tablet" ? 3 : 4;
  const gutter = bp === "phone" ? 12 : bp === "tablet" ? 20 : 28;
  const contentWidth = Math.min(width, MAX_CONTENT_WIDTH);
  return {
    width,
    height,
    bp,
    columns,
    gutter,
    /** Percentage width of one grid cell, e.g. "50%". */
    cellWidth: `${100 / columns}%` as `${number}%`,
    /** Card width used in horizontal rails. */
    railCardWidth: bp === "phone" ? 156 : bp === "tablet" ? 200 : 232,
    isPhone: bp === "phone",
    contentWidth,
  };
}
