/**
 * Each drawing: its box (feet at y 0), where the face sits in it (0..1), how far the face may
 * travel, how many bending segments it has, and the top edge of a page that turns.
 */
export const SPECS = {
  kal: {
    large: { box: [-94, -292, 188, 292], faceX: 0.5, faceY: 0.31, travelX: 26, travelY: 9, segments: 6, page: -92 },
    small: { box: [-31, -72, 62, 72], faceX: 0.5, faceY: 0.3, travelX: 8, travelY: 2, segments: 0, page: -40 },
  },
  daun: { large: { box: [-60, -336, 120, 336], faceX: 0.5, faceY: 0.22, travelX: 13, travelY: 12, segments: 3 } },
  kak: { large: { box: [-90, -205, 180, 205], faceX: 0.5, faceY: 0.57, travelX: 22, travelY: 13, segments: 0 } },
  tun: { pot: { box: [-33, -63, 66, 63], faceX: 0.5, faceY: 0.6, travelX: 8, travelY: 3.4, segments: 0 } },
}
