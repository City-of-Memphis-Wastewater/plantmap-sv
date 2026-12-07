export const VALID_MINUTE_INT_LIST = [0, 15, 30, 45] as const;

// How big is a hover plot look back?
export const HISTORY_SECONDS = 48 * 60 * 60;

// Desired number of consecutive complete database intervals.
export const HISTORY_WINDOW_SLOTS = 192;

// Maximum age to search when filling gaps.
// Optional safety limit, separate from the desired window size.
export const HISTORY_MAX_LOOKBACK_DAYS = 14;

