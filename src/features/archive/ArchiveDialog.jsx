import { useState } from 'react'
import { useNavigate } from 'react-router'
import { toast } from 'sonner'
import { Button } from '@/shared/ui/Button'
import { Dialog } from '@/shared/ui/Dialog'
import { Field, TextInput } from '@/shared/ui/Field'
import { useArchiveMandalart } from '@/data/hooks'
import { cn } from '@/shared/lib/cn'

const WORD = 'AKHIRI'

/**
 * Archive the active mandalart, then open the wizard (copying the structure or empty).
 * `early`: the period still has `left` days. There is no way back, so the word has to be typed.
 */
export function ArchiveDialog({ tree, early, left, onClose }) {
  const navigate = useNavigate()
  const archive = useArchiveMandalart()
  const [copy, setCopy] = useState(true)
  const [word, setWord] = useState('')

  async function run() {
    try {
      await archive.mutateAsync(tree.id)
      toast.success('Periode diarsipkan')
      navigate('/buat', { replace: true, state: copy ? { copyFrom: tree } : null })
    } catch {
      toast.error('Gagal mengarsipkan. Coba lagi.')
    }
  }

  const option = (value, title, desc) => (
    <button type="button" role="radio" aria-checked={copy === value} onClick={() => setCopy(value)}
      className={cn('pressable rounded-[var(--radius-panel)] border p-4 text-left transition-[border-color,background-color] duration-150',
        copy === value ? 'border-kon bg-kon-tint' : 'border-rule bg-surface hover:border-rule-strong')}>
      <span className="block font-medium">{title}</span>
      <span className="mt-0.5 block text-sm text-muted">{desc}</span>
    </button>
  )

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}
      title={early ? 'Akhiri periode lebih awal?' : 'Arsipkan & mulai baru'}
      description={early ? `Periodenya masih ${left} hari lagi. Kalau diakhiri, Mandalart ini pindah ke Arsip dan cuma bisa dilihat. Ini tidak bisa dibatalkan.` : 'Mandalart ini pindah ke Arsip. Riwayatnya tetap bisa dilihat kapan saja.'}
      footer={<><Button variant="ghost" onClick={onClose}>Batal</Button>{early
        ? <Button variant="danger" disabled={word.trim().toUpperCase() !== WORD} loading={archive.isPending} onClick={run}>Akhiri periode</Button>
        : <Button loading={archive.isPending} onClick={run}>Arsipkan</Button>}</>}>
      {early && <p className="mb-2 text-sm font-medium">Setelah itu, Mandalart berikutnya:</p>}
      <div role="radiogroup" aria-label="Mandalart berikutnya" className="grid gap-2">
        {option(true, 'Salin struktur', 'Tujuan, aspek, dan aksi dibawa. Target terakhir jadi target awal.')}
        {option(false, 'Mulai kosong', 'Susun Mandalart baru dari nol.')}
      </div>
      {early && (
        <Field label={`Ketik ${WORD} untuk konfirmasi`} className="mt-4">
          {({ id }) => <TextInput id={id} value={word} onChange={(e) => setWord(e.target.value)} autoComplete="off" autoCapitalize="characters" />}
        </Field>
      )}
    </Dialog>
  )
}
