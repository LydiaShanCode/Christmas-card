import { useLayoutEffect, useRef } from 'react'
import './Selection.css'

// Each highlight rests inside its own item, so scrolling and resizing need no listeners.
export function useSelectionTravel<T extends HTMLElement>() {
  const root = useRef<T>(null)
  const previous = useRef<HTMLElement | null>(null)
  const motion = useRef<Animation | undefined>(undefined)
  const clicked = useRef<Element | null>(null)

  useLayoutEffect(() => {
    const list = root.current!
    const capture = (event: MouseEvent) => {
      clicked.current = event.detail && event.target instanceof Element
        ? event.target.closest('a, button')
        : null
    }
    const reset = () => { clicked.current = null }
    list.addEventListener('click', capture, true)
    list.addEventListener('keydown', reset, true)
    return () => {
      list.removeEventListener('click', capture, true)
      list.removeEventListener('keydown', reset, true)
      motion.current?.cancel()
    }
  }, [])

  useLayoutEffect(() => {
    const list = root.current!
    const next = list.querySelector<HTMLElement>('[data-active] > .b-selection')
    const last = previous.current
    if (last === next) return
    previous.current = next
    const travel = clicked.current === next?.parentElement
    clicked.current = null
    if (!travel || !last || !next || !list.contains(last) ||
        list.closest('.b-menu-popover') || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      motion.current?.cancel()
      return
    }

    // Read the moving highlight before canceling so a rapid second click continues from here.
    const from = last.getBoundingClientRect()
    motion.current?.cancel()
    const to = next.getBoundingClientRect()
    if (!from.width || !to.width || !from.height || !to.height) return
    const style = getComputedStyle(list)
    // CSS minifiers can serialize 120ms as .12s.
    const time = style.getPropertyValue('--duration-fast').trim()
    const duration = parseFloat(time) * (time.endsWith('ms') ? 1 : 1000)
    if (!duration || !next.animate) return
    const transform = `translate(${from.x - to.x}px, ${from.y - to.y}px) scale(${from.width / to.width}, ${from.height / to.height})`
    motion.current = next.animate([{ transform }, { transform: 'none' }], {
      duration, easing: style.getPropertyValue('--ease-out').trim(),
    })
  })

  return root
}
