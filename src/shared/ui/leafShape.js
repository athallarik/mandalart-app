/** One leaf, growing from (0, 0) to the right. */
export const LEAF = 'M0 0C6-15 22-21 41-12C33 7 14 10 0 0Z'

/** Never shrink a started leaf to a dot: the first bit of progress already reads as a leaf. */
export const leafScale = (ratio) => (ratio > 0 ? 0.4 + 0.6 * Math.min(1, ratio) : 0)
