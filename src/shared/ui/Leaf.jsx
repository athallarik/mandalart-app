import { LEAF, leafScale } from './leafShape'

/** An outlined leaf that fills from its base as `ratio` goes from 0 to 1. */
export function Leaf({ ratio, fill, stroke = 'var(--leaf-line)', paper = 'var(--surface)' }) {
  return (
    <>
      <path d={LEAF} fill={paper} stroke={stroke} strokeWidth="1.5" />
      <g className="grow" style={{ transform: `scale(${leafScale(ratio)})` }}><path d={LEAF} fill={fill} /></g>
    </>
  )
}
