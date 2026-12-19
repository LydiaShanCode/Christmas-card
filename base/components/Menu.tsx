import { cloneElement, useEffect, useLayoutEffect, useRef, useState, type HTMLAttributes, type ReactElement, type ReactNode } from 'react'
import { useSelectionTravel } from './useSelectionTravel'
import { cx } from '../cx'
import { Shortcut } from './Kbd'
import './Menu.css'

export function MenuList({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  const selection = useSelectionTravel<HTMLDivElement>()
  return <div ref={selection} role="menu" className={cx('b-menu', className)} {...rest} />
}

export interface MenuItemProps extends Omit<HTMLAttributes<HTMLButtonElement>, 'onSelect'> {
  icon?: ReactNode
  shortcut?: string[]
  checked?: boolean
  active?: boolean
  danger?: boolean
  disabled?: boolean
  onSelect?: () => void
}

export function MenuItem({ icon, shortcut, checked, active, danger, disabled, onSelect, className, children, ...rest }: MenuItemProps) {
  return (
    <button
      type="button"
      role="menuitem"
      disabled={disabled}
      className={cx('b-menu__item', className)}
      data-active={active || undefined}
      data-danger={danger || undefined}
      onClick={onSelect}
      {...rest}
    >
      <span aria-hidden="true" className="b-selection" />
      {icon && <span className="b-menu__icon">{icon}</span>}
      <span className="b-menu__text">{children}</span>
      {checked && (
        <svg className="b-menu__check" viewBox="0 0 14 14" width="14" height="14" aria-hidden>
          <path d="M3.5 7.2 5.9 9.5l4.6-5" />
        </svg>
      )}
      {shortcut && <Shortcut keys={shortcut} size="sm" className="b-menu__shortcut" />}
    </button>
  )
}

export function MenuSeparator() {
  return <div role="separator" className="b-menu__separator" />
}

export function MenuLabel({ children }: { children: ReactNode }) {
  return <div className="b-menu__label">{children}</div>
}

export interface MenuProps {
  trigger: ReactElement<{ onClick?: () => void; 'aria-expanded'?: boolean; 'aria-haspopup'?: string }>
  children: ReactNode
  align?: 'start' | 'end'
  width?: number | string
  label?: string
  className?: string
}

export function Menu({ trigger, children, align = 'start', width = 220, label, className }: MenuProps) {
  const [open, setOpen] = useState(false)
  const [mounted, setMounted] = useState(false)
  const root = useRef<HTMLSpanElement>(null)
  const list = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    if (open) setMounted(true)
  }, [open])

  const focusTrigger = () => root.current?.querySelector<HTMLElement>('[aria-haspopup="menu"]')?.focus()

  useLayoutEffect(() => {
    if (!open || !mounted) return
    const menu = list.current
    const item = menu?.querySelector<HTMLElement>('[aria-checked="true"]:not(:disabled)')
      ?? menu?.querySelector<HTMLElement>('.b-menu__item:not(:disabled)')
    item?.focus({ preventScroll: true })
  }, [mounted, open])

  useEffect(() => {
    if (!open) return
    const onDown = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Tab') {
        if (e.key === 'Escape') {
          e.preventDefault()
          e.stopPropagation()
        }
        setOpen(false)
        focusTrigger()
        return
      }
      if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) {
        e.preventDefault()
        const items = [...(list.current?.querySelectorAll<HTMLButtonElement>('.b-menu__item:not(:disabled)') ?? [])]
        const i = items.indexOf(document.activeElement as HTMLButtonElement)
        if (!items.length) return
        const next = e.key === 'Home' ? 0 : e.key === 'End' ? items.length - 1 : e.key === 'ArrowDown' ? (i + 1) % items.length : (i - 1 + items.length) % items.length
        items[next]?.focus()
      }
    }
    document.addEventListener('pointerdown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <span ref={root} className={cx('b-menu-root', className)}
      onKeyDown={e => {
        if (!open && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
          e.preventDefault()
          e.stopPropagation()
          setOpen(true)
        }
      }}
      onBlur={e => {
        if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setOpen(false)
      }}
    >
      {cloneElement(trigger, {
        onClick: () => setOpen((o) => !o),
        'aria-expanded': open,
        'aria-haspopup': 'menu',
      })}
      {mounted && (
        <div
          ref={list}
          aria-hidden={!open}
          className="b-menu-popover"
          data-open={open || undefined}
          data-align={align}
          style={{ width }}
          onTransitionEnd={(e) => {
            if (!open && e.propertyName === 'opacity') setMounted(false)
          }}
          onClick={(e) => {
            if ((e.target as HTMLElement).closest('.b-menu__item')) {
              setOpen(false)
              focusTrigger()
            }
          }}
        >
          <MenuList aria-label={label}>{children}</MenuList>
        </div>
      )}
    </span>
  )
}
