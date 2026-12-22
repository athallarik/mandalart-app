import { useEffect, useState } from 'react'
import { troubleOf } from './queryState'

/**
 * Follows a query that cannot get its data: 'offline', 'trying' (after a tap on retry),
 * 'back' (the connection returned and the data is on its way), or null.
 */
export function useTrouble(query) {
  const now = troubleOf(query)
  const [stuck, setStuck] = useState(false)
  const [returned, setReturned] = useState(false)
  // remembered while rendering: a query that resumes looks just like a first load
  if (now && !stuck) setStuck(true)
  if (stuck && query.data !== undefined) { setStuck(false); setReturned(false) }

  useEffect(() => {
    if (!stuck) return
    const back = () => setReturned(true)
    const gone = () => setReturned(false)
    window.addEventListener('online', back)
    window.addEventListener('offline', gone)
    return () => { window.removeEventListener('online', back); window.removeEventListener('offline', gone) }
  }, [stuck])

  if (query.data !== undefined || !(stuck || now)) return null
  if (query.fetchStatus !== 'fetching') return 'offline'
  return returned ? 'back' : 'trying'
}
