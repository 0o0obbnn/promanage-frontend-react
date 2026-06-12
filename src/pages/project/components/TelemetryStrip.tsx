import React from 'react'

interface TelemetryStripProps {
  label: string
  live?: boolean
  actions?: React.ReactNode
  children?: React.ReactNode
}

export const TelemetryStrip: React.FC<TelemetryStripProps> = ({
  label,
  live = true,
  actions,
  children
}) => {
  return (
    <section className="bg-zinc-900/30 backdrop-blur-md border border-zinc-800/80 rounded-xl p-5 mb-6 shadow-[inset_0_1px_1px_rgba(255,255,255,0.05)]">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-5">
        <div className="flex flex-col gap-1">
          <span className="text-[11px] font-semibold font-mono tracking-widest text-indigo-400 select-none uppercase">
            {label}
          </span>
          {live && (
            <div className="flex items-center gap-1.5 mt-0.5 select-none">
              <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
              <span className="text-[9px] font-mono text-zinc-500 tracking-wider">
                Live Telemetry Active
              </span>
            </div>
          )}
        </div>
        {actions && <div className="flex items-center gap-3 shrink-0">{actions}</div>}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {children}
      </div>
    </section>
  )
}

interface TelemetryNodeProps {
  label: string
  value: string | number
  subText?: string
  colorClass?: string
}

export const TelemetryNode: React.FC<TelemetryNodeProps> = ({
  label,
  value,
  subText,
  colorClass = 'text-zinc-100'
}) => {
  return (
    <div className="flex flex-col gap-1.5 p-3.5 bg-zinc-950/40 border border-zinc-850 rounded-lg">
      <span className="text-[10px] font-mono text-zinc-500 tracking-wider uppercase select-none">
        {label}
      </span>
      <div className="flex items-baseline gap-2">
        <span className={`text-2xl font-bold font-mono tracking-tight tabular-nums ${colorClass}`}>
          {value}
        </span>
        {subText && (
          <span className="text-[10px] font-mono text-zinc-500 select-none">
            {subText}
          </span>
        )}
      </div>
    </div>
  )
}
