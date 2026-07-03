import type { ReactNode } from 'react'
import { MotionConfig } from 'framer-motion'

/**
 * Global MotionConfig wrapper.
 *
 * `reducedMotion="user"` makes every framer-motion animation (springs,
 * keyframes, layout transitions) automatically downgrade to instant
 * transitions when the user has "reduce motion" enabled at the OS level.
 *
 * CSS/Tailwind animations are handled by the companion media query in
 * `src/index.css`. Together they provide full reduced-motion coverage.
 */
export function MotionConfigProvider({ children }: { children: ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>
}
