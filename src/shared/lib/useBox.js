import { useCallback, useRef, useState } from 'react'

/** The inner size of an element, kept up to date: `const [ref, box] = useBox()`. */
export function useBox() {
  const [box, setBox] = useState(null)
  const observer = useRef(null)
  const ref = useCallback((node) => {
    observer.current?.disconnect()
    observer.current = null
    if (!node) return
    const read = () => setBox((b) => (b && b.width === node.clientWidth && b.height === node.clientHeight ? b : { width: node.clientWidth, height: node.clientHeight }))
    read()
    if (typeof ResizeObserver === 'undefined') return
    observer.current = new ResizeObserver(read)
    observer.current.observe(node)
  }, [])
  return [ref, box]
}
