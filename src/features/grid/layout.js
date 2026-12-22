/**
 * Mandalart 3x3 ring: for each visual cell (row-major), which slot sits there.
 * -1 is the centre. Slots go clockwise from the top-left.
 */
export const RING = [0, 1, 2, 7, -1, 3, 6, 5, 4]

/** How far back logs are loaded: enough for the 7-day grid and a visible streak. */
export const LOG_WINDOW_DAYS = 60

/** What the leaves on a grid mean, in the same words everywhere. */
export const leafLegend = (span) => `Daun makin besar dan gelap, makin konsisten ${span}.`
