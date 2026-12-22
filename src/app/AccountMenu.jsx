import { useState } from 'react'
import { Link } from 'react-router'
import * as Popover from '@radix-ui/react-popover'
import { UserRound } from 'lucide-react'
import { signOut } from '@/features/auth/signOut'
import { cn } from '@/shared/lib/cn'
import { useProfile } from '@/data/hooks'
import { useMascot } from '@/features/mascot/mascotContext'

const MODE_LABEL = { on: 'Aktif', calm: 'Kalem', off: 'Mati' }
const NEXT_MODE = { on: 'calm', calm: 'off', off: 'on' }

/** Avatar button with the rarely used things: account settings, mascot mode, sign out. */
export function AccountMenu() {
  const { data: profile } = useProfile()
  const { mode, setMode } = useMascot()
  const [open, setOpen] = useState(false)
  const name = profile?.displayName || profile?.email?.split('@')[0] || 'Akun'
  const item = 'pressable flex h-11 w-full items-center rounded-[var(--radius-control)] px-3 text-left text-sm font-semibold transition-[background-color,transform] duration-150 hover:bg-paper md:h-10'

  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger aria-label="Menu akun"
        className={cn('pressable grid size-11 place-items-center rounded-full transition-[background-color,transform] duration-150 hover:bg-sunk', open && 'bg-sunk')}>
        <UserRound className="size-[1.375rem]" aria-hidden />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content align="end" sideOffset={8}
          className="popover z-50 w-64 rounded-[var(--radius-panel)] border border-rule bg-surface p-2 text-ink shadow-[var(--shadow-float)] outline-none">
          <div className="mb-1.5 border-b border-rule px-3 pb-3 pt-2">
            <p className="font-bold">{name}</p>
            {profile?.email && <p className="truncate text-xs text-muted">{profile.email}</p>}
          </div>
          <Link to="/pengaturan" onClick={() => setOpen(false)} className={item}>Akun & pengaturan</Link>
          <button type="button" onClick={() => setMode(NEXT_MODE[mode])} className={item} aria-label={`Gerak karakter: ${MODE_LABEL[mode]}. Ganti mode`}>
            Gerak karakter
            <span className={cn('ml-auto text-xs font-semibold', mode === 'off' ? 'text-muted' : 'text-done')}>{MODE_LABEL[mode]}</span>
          </button>
          <button type="button" onClick={signOut} className={cn(item, 'text-danger')}>Keluar</button>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  )
}
