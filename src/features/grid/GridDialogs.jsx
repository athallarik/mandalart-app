import { useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/shared/ui/Button'
import { Dialog } from '@/shared/ui/Dialog'
import { Field, TextInput } from '@/shared/ui/Field'
import { ActionEditor } from '@/features/wizard/ActionEditor'
import { validateActionDraft } from '@/features/wizard/wizardModel'
import { useCreateAction, useSaveAspect } from '@/data/hooks'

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

export function AspectTitleDialog({ mandalartId, slot, initial = '', onClose }) {
  const save = useSaveAspect()
  const [title, setTitle] = useState(initial)
  const [error, setError] = useState(null)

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

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()} title={initial ? 'Ubah nama aspek' : 'Tambah aspek'}
      footer={<><Button variant="ghost" onClick={onClose}>Batal</Button><Button onClick={submit} loading={save.isPending}>Simpan</Button></>}>
      <form onSubmit={submit}>
        <Field label="Nama aspek" error={error}>
          {({ id, describedBy, invalid }) => <TextInput id={id} autoFocus maxLength={40} value={title} placeholder="mis. Kesehatan"
            onChange={(e) => { setTitle(e.target.value); setError(null) }} aria-describedby={describedBy} aria-invalid={invalid} />}
        </Field>
      </form>
    </Dialog>
  )
}
