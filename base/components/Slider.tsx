import type { CSSProperties, ReactNode } from 'react'
import './Slider.css'

export function ControlField({ label, value, children }: {
  label: string
  value?: ReactNode
  children: ReactNode
}) {
  return <div className="b-control-field">
    <div className="b-control-caption">{label}<span>{value}</span></div>
    {children}
  </div>
}

export interface SliderProps {
  label: string
  value: number
  min?: number
  max?: number
  step?: number
  unit?: string
  disabled?: boolean
  onChange: (value: number) => void
}

export function Slider({ label, value, min = 0, max = 100, step = 1, unit = '', disabled, onChange }: SliderProps) {
  const current = Math.min(max, Math.max(min, value))
  const fill = max > min ? (current - min) / (max - min) * 100 : 0
  return <ControlField label={label} value={current + unit}>
    <input className="b-slider" type="range" aria-label={label}
      aria-valuetext={current + unit} min={min} max={max} step={step}
      style={{ '--slider-fill': fill + '%' } as CSSProperties}
      disabled={disabled} value={current} onChange={e => onChange(e.currentTarget.valueAsNumber)} />
  </ControlField>
}
