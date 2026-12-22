import { Character } from '@/features/characters/Character'
import { Flower } from '@/features/characters/shapes'

/** The state of a sheet or a moment, as a face. */
const FACES = { smile: { face: 'senyum' }, happy: { face: 'senang' }, wow: { face: 'kaget' }, sleepy: { face: 'datar', shut: true } }

/** Tunas' pot. With onPoke it is a button that answers with a status line. */
export function TunasPot({ face, onPoke, label, className }) {
  return <Character who="tun" size="pot" {...FACES[face]} onPoke={onPoke} label={label} className={className} />
}

/** The flower that opens on a full sheet. */
export const Bloom = ({ open }) => <g className="tn-bloom" data-on={open || undefined}><Flower /></g>
