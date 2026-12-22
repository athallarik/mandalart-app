import { useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { isSubscribed, pushSupport, sendTest, subscribe, unsubscribe } from './push'

const MESSAGE = {
  denied: 'Notifikasi diblokir. Izinkan dulu di pengaturan HP atau browser.',
  'no-worker': 'Pengingat cuma jalan di web yang sudah di-deploy, bukan di server dev.',
  'server-unconfigured': 'Server belum disiapkan. Cek langkah Pengingat di README.',
}
const explain = (e, fallback) => { console.error(e); toast.error(MESSAGE[e.reason] ?? fallback) }

/** State and actions for the daily reminder on this device. */
export function useReminder() {
  const qc = useQueryClient()
  const [busy, setBusy] = useState(false)
  const support = pushSupport()
  const q = useQuery({ queryKey: ['push'], queryFn: isSubscribed, enabled: support === 'ready', retry: false })

  async function run(fn, fallback, success) {
    setBusy(true)
    try {
      await fn()
      if (success) toast.success(success)
      return true
    } catch (e) {
      explain(e, fallback)
      return false
    } finally {
      setBusy(false)
      qc.invalidateQueries({ queryKey: ['push'] })
    }
  }

  return {
    support,
    on: q.data === true,
    loading: q.isLoading,
    busy,
    enable: () => run(subscribe, 'Pengingat gagal dinyalakan. Coba lagi.', 'Pengingat nyala di perangkat ini'),
    disable: () => run(unsubscribe, 'Pengingat gagal dimatikan. Coba lagi.'),
    test: () => run(sendTest, 'Tes gagal dikirim. Coba lagi sebentar.', 'Terkirim. Cek notifikasimu.'),
  }
}
