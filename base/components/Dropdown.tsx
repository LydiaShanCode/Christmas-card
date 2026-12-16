import { ChevronDown } from 'lucide-react'
import { Menu, MenuItem } from './Menu'
import { Pressable } from './Pressable'
import './Input.css'
import './Dropdown.css'

export interface DropdownProps<T extends string> {
  label: string
  value: T
  options: Record<T, string>
  onChange: (value: T) => void
  disabled?: boolean
}

export function Dropdown<T extends string>({ label, value, options, onChange, disabled }: DropdownProps<T>) {
  return (
    <Menu
      className="b-dropdown"
      width="100%"
      label={label}
      trigger={
        <Pressable className="b-input b-dropdown__trigger" disabled={disabled} aria-label={label + ': ' + options[value]}>
          <span>{options[value]}</span>
          <ChevronDown size={14} strokeWidth={1.75} aria-hidden />
        </Pressable>
      }
    >
      {(Object.keys(options) as T[]).map(key => (
        <MenuItem key={key} tabIndex={-1} role="menuitemradio" aria-checked={key === value}
          checked={key === value} active={key === value} onSelect={() => onChange(key)}>
          {options[key]}
        </MenuItem>
      ))}
    </Menu>
  )
}
