import { forwardRef, type ButtonHTMLAttributes } from 'react'
import { cx } from '../cx'
import './Pressable.css'

export const Pressable = forwardRef<HTMLButtonElement, ButtonHTMLAttributes<HTMLButtonElement>>(
  function Pressable({ className, type = 'button', ...props }, ref) {
    return <button ref={ref} type={type} className={cx('b-pressable', className)} {...props} />
  },
)
