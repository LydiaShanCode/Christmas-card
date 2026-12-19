import { Dropdown } from '../components/Dropdown'
import { useLayoutEffect, useState } from 'react'
import './quiet-luxury/tokens.css'
import './quiet-luxury/materials.css'
import './quiet-luxury/components.css'
import './aero/tokens.css'
import './aero/components.css'
import './switcher.css'

export const brands = { base: 'No brand', 'quiet-luxury': 'Quiet Luxury', aero: 'Aero' } as const
export type BrandName = keyof typeof brands

export function useBrand(key = 'base-brand', fallback: BrandName = 'base') {
  const [brand, setBrand] = useState<BrandName>(() => {
    try {
      const value = localStorage.getItem(key)
      if (value && Object.prototype.hasOwnProperty.call(brands, value)) return value as BrandName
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
    <div className="b-brand-picker">
      {!hideLabel && 'Brand'}
      <Dropdown label="Brand" options={brands} value={brand} onChange={setBrand} />
    </div>
  )
}
