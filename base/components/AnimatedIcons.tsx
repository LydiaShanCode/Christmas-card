import * as React from 'react'
import './AnimatedIcons.css'

export type AnimatedIconName = 'add-card' | 'download-card' | 'share' | 'send' | 'check'
export interface AnimatedIconProps {
  name: AnimatedIconName
  size?: number
  replay?: boolean
  done?: boolean
}

function ShareMark({ done, send }: { done: boolean; send: boolean }) {
  // Two jointed strokes share a pivot in both the arrowhead and the tick.
  return <g className="b-share" data-done={done} data-send={send}>
    {send ? <path className="b-share-base" d="M15 5.2 2.5 10l8.3 3.2L14 21.5 18.8 9M10.8 13.2 21 3" /> :
    <g className="b-share-base">
      <path d="M8 10H6a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7a2 2 0 0 0-2-2h-2" />
      <path d="M12 3.5V15" />
    </g>}
    <g className="b-share-joint">
      <path d="M0 0h6.4" />
      <path d="M0 0h14.08" />
    </g>
  </g>
}

export function AnimatedIcon({ name, size = 24, replay, done = false }: AnimatedIconProps) {
  return <svg className="b-motion-icon" data-replay={replay || undefined} width={size} height={size}
    viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {name === 'share' || name === 'send' || name === 'check' ? <ShareMark send={name === 'send'} done={done || name === 'check'} /> : name === 'add-card' ? <>
      <g className="b-greeting">
        <path transform="rotate(-12 11 12)"
          d="M4 6 15 3v3M9 20H5.5A1.5 1.5 0 0 1 4 18.5V6h13A1.5 1.5 0 0 1 18.5 7.5V11" />
      </g>
      <path className="b-card-plus" d="M17.5 13v9M13 17.5h9" />
    </> : <>
      <path className="b-card-arrow" d="M12 3v12m-5-5 5 5 5-5" />
      <path d="M3 15v3.5A2.5 2.5 0 0 0 5.5 21h13a2.5 2.5 0 0 0 2.5-2.5V15" />
    </>}
  </svg>
}

export interface IconSwapProps {
  active: boolean
  from: React.ReactElement
  to: React.ReactElement
}

// The caller owns state, accessible naming and feedback. Keep both layers
// mounted so interrupted transitions can reverse without a jump.
export function IconSwap({ active, from, to }: IconSwapProps) {
  if (from.type === AnimatedIcon && to.type === AnimatedIcon &&
      (from.props.name === 'share' || from.props.name === 'send') && to.props.name === 'check') {
    return <AnimatedIcon {...from.props} done={active} />
  }
  return <span className="b-icon-swap" aria-hidden="true">
    <span data-hidden={active}>{from}</span>
    <span data-hidden={!active}>{to}</span>
  </span>
}
