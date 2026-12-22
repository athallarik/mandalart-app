import * as RD from '@radix-ui/react-dialog'
import { X } from 'lucide-react'
import { cn } from '@/shared/lib/cn'

/** Centered dialog on desktop; bottom sheet on phones unless sheetOnMobile is false. `above` stands on its top edge. */
export function Dialog({ open, onOpenChange, title, description, children, footer, sheetOnMobile = true, above }) {
  return (
    <RD.Root open={open} onOpenChange={onOpenChange}>
      <RD.Portal>
        <RD.Overlay className="dialog-overlay fixed inset-0 z-40" />
        <RD.Content
          className={cn(
            'fixed z-50 flex max-h-[90dvh] flex-col bg-surface text-ink shadow-[var(--shadow-float)] outline-none',
            sheetOnMobile ? 'sheet-panel' : 'dialog-panel',
          )}
        >
          {sheetOnMobile && <div className="mx-auto mt-2 h-1 w-10 rounded-full bg-rule-strong md:hidden" aria-hidden />}
          <div className="flex items-start justify-between gap-4 px-5 pt-4 md:pt-5">
            <div>
              <RD.Title className="text-[1.25rem] font-bold tracking-[-0.01em]">{title}</RD.Title>
              {description && <RD.Description className="mt-1 text-sm text-muted">{description}</RD.Description>}
            </div>
            <RD.Close className="pressable -mr-2 -mt-1 grid size-10 place-items-center rounded-[var(--radius-control)] text-muted hover:bg-sunk hover:text-ink" aria-label="Tutup">
              <X className="size-5" aria-hidden />
            </RD.Close>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">{children}</div>
          {footer && <div className="flex justify-end gap-2 border-t border-rule px-5 py-3">{footer}</div>}
          {above && <div className="dialog-above absolute bottom-full left-6">{above}</div>}
        </RD.Content>
      </RD.Portal>
    </RD.Root>
  )
}
