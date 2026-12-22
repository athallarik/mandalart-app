import { NavLink, Outlet, useLocation } from 'react-router'
import { motion } from 'motion/react'
import { Archive, LayoutGrid, PencilLine } from 'lucide-react'
import { cn } from '@/shared/lib/cn'
import { Mark } from '@/shared/ui/Mark'
import { AccountMenu } from './AccountMenu'

const NAV = [
  { to: '/catat', label: 'Catat', icon: PencilLine },
  { to: '/grid', label: 'Grid', icon: LayoutGrid },
  { to: '/arsip', label: 'Arsip', icon: Archive },
]

/** On phones these pages open with a header of their own. */
const OWN_HEADER = /^\/(catat|grid|aksi)(\/|$)/

export function AppShell() {
  const { pathname } = useLocation()
  // the action detail page belongs to the grid
  const isOn = (to, isActive) => (to === '/grid' ? isActive || pathname.startsWith('/aksi/') : isActive)

  return (
    <div className="min-h-dvh pb-[calc(3.75rem+env(safe-area-inset-bottom))] md:pb-0">
      <header className={cn('sticky top-0 z-30 border-b border-rule bg-surface pt-[env(safe-area-inset-top)]', OWN_HEADER.test(pathname) && 'hidden md:block')}>
        <div className="flex h-[59px] items-center gap-6 px-4 md:px-7">
          <NavLink to="/catat" className="flex h-11 items-center gap-3" aria-label="Mandalart, ke Catat">
            <Mark size={26} />
            <span className="text-[1.25rem] font-bold tracking-[-0.01em]">Mandalart</span>
          </NavLink>
          <nav className="hidden self-stretch md:flex" aria-label="Utama">
            {NAV.map(({ to, label }) => (
              <NavLink key={to} to={to}
                className={({ isActive }) => cn('flex items-center px-4 transition-[color] duration-150',
                  isOn(to, isActive) ? 'font-bold text-ink shadow-[inset_0_-3px_0_var(--ink)]' : 'text-muted hover:text-ink')}>
                {label}
              </NavLink>
            ))}
          </nav>
          <span className="flex-1" />
          <AccountMenu />
        </div>
      </header>

      {/* fade only: a transform here would trap the fixed layers of the pages */}
      <motion.div key={pathname.split('/')[1] || 'home'} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }}>
        <Outlet />
      </motion.div>

      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-rule bg-surface pb-[env(safe-area-inset-bottom)] md:hidden" aria-label="Utama">
        <ul className="grid h-[calc(3.75rem-1px)] grid-cols-3">
          {NAV.map(({ to, label, icon: Icon }) => (
            <li key={to} className="flex">
              <NavLink to={to}
                className={({ isActive }) => cn('flex w-full items-center justify-center gap-2 text-[0.9375rem] transition-[color] duration-150',
                  isOn(to, isActive) ? 'font-bold text-ink shadow-[inset_0_3px_0_var(--ink)]' : 'text-muted')}>
                <Icon className="size-5" strokeWidth={2} aria-hidden />
                {label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  )
}
