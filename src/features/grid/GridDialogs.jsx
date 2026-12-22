import { useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/shared/ui/Button'
import { Dialog } from '@/shared/ui/Dialog'
import { Field, TextInput, inputClass } from '@/shared/ui/Field'
import { ActionEditor } from '@/features/wizard/ActionEditor'
import { validateActionDraft } from '@/features/wizard/wizardModel'
import { cn } from '@/shared/lib/cn'
import { useCreateAction, useRemoveAspect, useSaveAspect, useUpdateGoal } from '@/data/hooks'

export function AddActionDialog({ target, onClose, today }) {
  const create = useCreateAction()
  const [draft, setDraft] = useState({ title: '', type: 'numeric', unit: 'menit', target: null })
  const [showError, setShowError] = useState(false)
  const error = validateActionDraft(draft)

  async function save() {
    if (!draft.title.trim()) return setShowError(true)
    if (error) return setShowError(true)
    try {
      await create.mutateAsync({ aspectId: target.aspect.id, action: { ...draft, position: target.slot }, today })
      toast.success('Aksi ditambahkan')
      onClose()
    } catch {
      toast.error('Gagal menambah aksi. Coba lagi.')
    }
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()} title="Tambah aksi" description={`Untuk aspek ${target.aspect.title}`}
      footer={<><Button variant="ghost" onClick={onClose}>Batal</Button><Button onClick={save} loading={create.isPending}>Simpan</Button></>}>
      <ActionEditor value={draft} onChange={setDraft} error={showError ? (error ?? (!draft.title.trim() ? 'Beri nama aksinya' : null)) : null} />
    </Dialog>
  )
}

/** Name an aspect, or delete it. Without `aspect` it adds one in `slot`. */
export function AspectDialog({ mandalartId, slot, aspect, onClose, onRemoved }) {
  const save = useSaveAspect()
  const remove = useRemoveAspect()
  const [title, setTitle] = useState(aspect?.title ?? '')
  const [error, setError] = useState(null)
  const [confirming, setConfirming] = useState(false)
  const count = aspect?.actions.filter((c) => c.action).length ?? 0

  async function submit(e) {
    e?.preventDefault()
    if (!title.trim()) return setError('Beri nama aspeknya')
    try {
      await save.mutateAsync({ mandalartId, position: slot, title })
      onClose()
    } catch {
      toast.error('Gagal menyimpan aspek. Coba lagi.')
    }
  }
  async function doRemove() {
    try {
      await remove.mutateAsync(aspect.id)
      toast.success('Aspek dihapus')
      onRemoved?.()
      onClose()
    } catch {
      toast.error('Gagal menghapus aspek. Coba lagi.')
    }
  }

  if (confirming) {
    return (
      <Dialog open onOpenChange={(o) => !o && onClose()} title={`Hapus ${aspect.title}?`}
        description={`${count ? `${count} aksi di dalamnya dan semua riwayatnya` : 'Aspek ini dan riwayat aksi lamanya'} hilang permanen, termasuk dari lembar yang sudah lewat. Ini tidak bisa dibatalkan.`}
        footer={<><Button variant="ghost" onClick={() => setConfirming(false)}>Batal</Button><Button variant="danger" loading={remove.isPending} onClick={doRemove}>Hapus permanen</Button></>}>
        <p className="text-sm text-muted">Cuma mau berhenti dari satu aksi? Hapus aksinya saja dari halaman Detail, riwayatnya tetap tersimpan.</p>
      </Dialog>
    )
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()} title={aspect ? 'Ubah aspek' : 'Tambah aspek'}
      footer={<>
        {aspect && <Button variant="quiet" className="mr-auto" onClick={() => setConfirming(true)}>Hapus aspek</Button>}
        <Button variant="ghost" onClick={onClose}>Batal</Button>
        <Button onClick={submit} loading={save.isPending}>Simpan</Button>
      </>}>
      <form onSubmit={submit}>
        <Field label="Nama aspek" error={error}>
          {({ id, describedBy, invalid }) => <TextInput id={id} autoFocus maxLength={40} value={title} placeholder="mis. Kesehatan"
            onChange={(e) => { setTitle(e.target.value); setError(null) }} aria-describedby={describedBy} aria-invalid={invalid} />}
        </Field>
      </form>
    </Dialog>
  )
}

export function GoalDialog({ tree, onClose }) {
  const save = useUpdateGoal()
  const [goal, setGoal] = useState(tree.goal)
  const [error, setError] = useState(null)

  async function submit(e) {
    e?.preventDefault()
    if (!goal.trim()) return setError('Tulis tujuannya dulu')
    try {
      await save.mutateAsync({ id: tree.id, goal })
      onClose()
    } catch {
      toast.error('Gagal menyimpan tujuan. Coba lagi.')
    }
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()} title="Ubah tujuan" description="Aspek, aksi, dan riwayatnya tidak berubah."
      footer={<><Button variant="ghost" onClick={onClose}>Batal</Button><Button onClick={submit} loading={save.isPending}>Simpan</Button></>}>
      <form onSubmit={submit}>
        <Field label="Tujuan utama" error={error}>
          {({ id, describedBy, invalid }) => <textarea id={id} autoFocus rows={3} maxLength={120} value={goal} className={cn(inputClass, 'h-auto resize-none py-3 leading-snug')}
            onChange={(e) => { setGoal(e.target.value); setError(null) }} aria-describedby={describedBy} aria-invalid={invalid} />}
        </Field>
      </form>
    </Dialog>
  )
}
