import React, { useEffect, useState } from 'react'
import { animate } from 'framer-motion'
import { useTranslation } from 'react-i18next'

interface CyberProgressProps {
  value: number // 0 to 100
  label?: string
  color?: 'indigo' | 'emerald' | 'amber' | 'sky' | 'rose'
}

export const CyberProgress = ({
  value,
  label,
  color = 'indigo'
}: CyberProgressProps) => {
  const { t } = useTranslation()
  const clampedValue = Math.min(100, Math.max(0, value))

  // Mount animation: start at 0, animate to target on first render
  const [animatedWidth, setAnimatedWidth] = useState(0)

  useEffect(() => {
    const controls = animate(0, clampedValue, {
      duration: 0.8,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (v) => setAnimatedWidth(v),
    })
    return () => controls.stop()
  }, [clampedValue])

  const colorMap = {
    indigo: {
      bar: 'bg-indigo-500 shadow-indigo-500/50',
      track: 'bg-indigo-950/20 border-indigo-900/10'
    },
    emerald: {
      bar: 'bg-emerald-500 shadow-emerald-500/50',
      track: 'bg-emerald-950/20 border-emerald-900/10'
    },
    amber: {
      bar: 'bg-amber-500 shadow-amber-500/50',
      track: 'bg-amber-950/20 border-amber-900/10'
    },
    sky: {
      bar: 'bg-sky-500 shadow-sky-500/50',
      track: 'bg-sky-950/20 border-sky-900/10'
    },
    rose: {
      bar: 'bg-rose-500 shadow-rose-500/50',
      track: 'bg-rose-950/20 border-rose-900/10'
    }
  }

  const selectedColor = colorMap[color]

  return (
    <div className="space-y-1.5 w-full">
      {(label || value !== undefined) && (
        <div className="flex items-center justify-between text-xs">
          {label && <span className="text-zinc-400 font-medium">{label}</span>}
          <span className="font-mono text-zinc-300 font-semibold tabular-nums">{clampedValue}%</span>
        </div>
      )}

      <div
        className={`relative h-2 w-full rounded-full border overflow-hidden ${selectedColor.track}`}
        role="progressbar"
        aria-valuenow={Math.round(clampedValue)}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={label || t('views.dashboard.cyberProgress.progress')}
      >
        <div
          className={`h-full rounded-full shadow-lg ${selectedColor.bar}`}
          style={{ width: `${animatedWidth}%` }}
        />
      </div>
    </div>
  )
}
export default CyberProgress
