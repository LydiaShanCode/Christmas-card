import { ChevronDown } from 'lucide-react'
import { useLayoutEffect, useState } from 'react'
import './quiet-luxury/tokens.css'
import './quiet-luxury/materials.css'
import './quiet-luxury/components.css'
import '../components/Input.css'
import './switcher.css'

export const brands = { base: 'No brand', 'quiet-luxury': 'Quiet Luxury' } as const
export type BrandName = keyof typeof brands

export function useBrand(key = 'base-brand', fallback: BrandName = 'base') {
  const [brand, setBrand] = useState<BrandName>(() => {
    try {
      const value = localStorage.getItem(key)
      if (value === 'base' || value === 'quiet-luxury') return value
    } catch {
      /* Storage can be unavailable in private tabs. */
    }
    return fallback
  })
  useLayoutEffect(() => {
    document.documentElement.dataset.brand = brand
    try {
      localStorage.setItem(key, brand)
    } catch {
      /* Keep the in-memory selection. */
    }
  }, [brand, key])
  return { brand, setBrand }
}

export function BrandSwitcher({ brand, setBrand, hideLabel = false }: { hideLabel?: boolean; brand: BrandName; setBrand: (brand: BrandName) => void }) {
  return (
    <label className="b-brand-picker">
      {!hideLabel && 'Brand'}
      <span className="b-brand-picker__field">
        <select className="b-input" value={brand} aria-label="Brand" onChange={(e) => setBrand(e.target.value as BrandName)}>
          {Object.entries(brands).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
        <ChevronDown size={14} strokeWidth={1.75} aria-hidden="true" />
      </span>
    </label>
  )
}
