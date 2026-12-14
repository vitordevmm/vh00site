import type { CSSProperties } from 'react'

export function Skeleton({ width = '100%', height = 16, radius = 6, className = '' }: {
  width?: CSSProperties['width']
  height?: CSSProperties['height']
  radius?: CSSProperties['borderRadius']
  className?: string
}) {
  return <span className={`ui-skeleton ${className}`} style={{ width, height, borderRadius: radius }} aria-hidden="true" />
}
