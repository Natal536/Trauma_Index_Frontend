// =====================================================================
// Shared display values for the data exploration screens.
// Every domain (road accidents, violence, education...) uses these,
// so all screens look and behave the same.
// =====================================================================

/** Line colors, in order (from the Version 3 mockup). */
export const LINE_COLORS = ["#41645A", "#C2410C", "#4F8EA3", "#B8902A", "#8E4FB5", "#7EAA85"];

/** At most one line per color: more lines than this makes the chart unreadable. */
export const MAX_SERIES = LINE_COLORS.length;

/** Pie slices before the rest are merged into "others". */
export const MAX_SLICES = 6;
export const OTHERS_KEY = "אחרים";
export const OTHERS_COLOR = "#B7C4BB";

/** The event the screens compare before/after. */
export const EVENT_MONTH = "2023-10"; // first month of the "after" period
export const EVENT_LABEL = "7 באוקטובר 2023";
