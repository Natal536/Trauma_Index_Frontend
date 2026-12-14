// =====================================================================
// Shared display values for the data exploration screens.
// Every domain (road accidents, violence, education...) uses these,
// so all screens look and behave the same.
// =====================================================================

/** Line colors, in order (from the Version 3 mockup). */
export const LINE_COLORS = ["#1F4E8C", "#C2410C", "#8E4FB5", "#1E8A7E", "#6B7A8F", "#9A6B00"];

/** At most one line per color: more lines than this makes the chart unreadable. */
export const MAX_SERIES = LINE_COLORS.length;

/** Pie slices before the rest are merged into "others". */
export const MAX_SLICES = 6;
export const OTHERS_KEY = "אחרים";
export const OTHERS_COLOR = "#B8C2D1";

/** The event the screens compare before/after. */
export const EVENT_MONTH = "2023-10"; // first month of the "after" period
export const EVENT_LABEL = "7 באוקטובר 2023";
