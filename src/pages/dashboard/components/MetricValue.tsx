import React, { useEffect, useState } from 'react'
import { animate } from 'framer-motion'
import { ArrowUpRight, ArrowDownRight, Minus } from 'lucide-react'

interface Trend {
  value: number | string
  direction: 'up' | 'down' | 'neutral'
}

interface MetricValueProps {
  value: number | string
  label: string
  trend?: Trend
  icon?: React.ReactNode
}

/** Count-up hook: animates from 0 to the numeric value on mount and on change. */
function useCountUp(target: number, duration = 0.8) {
  const [display, setDisplay] = useState(0)

  useEffect(() => {
    const controls = animate(0, target, {
      duration,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (v) => setDisplay(v),
    })
    return () => controls.stop()
  }, [target, duration])

  return Math.round(display)
}

export const MetricValue = ({
  value,
  label,
  trend,
  icon
}: MetricValueProps) => {
  const isNumeric = typeof value === 'number'
  const animatedValue = useCountUp(isNumeric ? value : 0)

  return (
    <div className="flex flex-col h-full justify-between">
      <div className="flex items-center justify-between gap-4">
        <span className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">
          {label}
        </span>
        {icon && (
          <span className="text-zinc-500 p-1.5 bg-zinc-950/40 rounded-lg border border-zinc-900">
            {icon}
          </span>
        )}
      </div>

      <div className="mt-2 flex items-baseline gap-2">
        <span className="text-2xl font-bold tracking-tight text-zinc-100 tabular-nums">
          {isNumeric ? animatedValue : value}
        </span>

        {trend && (
          <span className={`inline-flex items-center gap-0.5 text-xs font-medium px-1.5 py-0.5 rounded ${
            trend.direction === 'up'
              ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
              : trend.direction === 'down'
                ? 'bg-red-500/10 text-red-400 border border-red-500/20'
                : 'bg-zinc-800 text-zinc-400 border border-zinc-700/50'
          }`}>
            {trend.direction === 'up' ? (
              <ArrowUpRight size={12} />
            ) : trend.direction === 'down' ? (
              <ArrowDownRight size={12} />
            ) : (
              <Minus size={12} />
            )}
            {trend.value}
          </span>
        )}
      </div>
    </div>
  )
}
export default MetricValue
