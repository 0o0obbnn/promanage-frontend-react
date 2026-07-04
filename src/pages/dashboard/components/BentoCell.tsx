import React from 'react'

interface BentoCellProps {
  title?: React.ReactNode
  subtitle?: React.ReactNode
  className?: string
  children: React.ReactNode
  extra?: React.ReactNode
  onClick?: () => void
}

export const BentoCell = ({
  title,
  subtitle,
  className = '',
  children,
  extra,
  onClick
}: BentoCellProps) => {
  return (
    <div
      onClick={onClick}
      className={`group relative bg-zinc-900/40 backdrop-blur-xl border border-zinc-800/80 hover:border-zinc-700/80 rounded-2xl p-5 shadow-xl transition-all duration-300 ${
        onClick ? 'cursor-pointer hover:scale-[1.01] hover:shadow-2xl hover:shadow-indigo-500/5' : ''
      } ${className}`}
    >
      {/* Background radial glow on hover */}
      {onClick && (
        <div className="absolute inset-0 rounded-2xl bg-gradient-to-tr from-indigo-500/5 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none" />
      )}

      {(title || subtitle || extra) && (
        <div className="flex items-start justify-between mb-4 gap-2 relative z-10">
          <div>
            {title && (
              <h3 className="font-semibold text-zinc-100 tracking-wide text-sm md:text-base">
                {title}
              </h3>
            )}
            {subtitle && (
              <p className="text-xs text-zinc-400 mt-0.5">
                {subtitle}
              </p>
            )}
          </div>
          {extra && <div className="shrink-0">{extra}</div>}
        </div>
      )}

      <div className="relative z-10 h-full flex flex-col justify-between">
        {children}
      </div>
    </div>
  )
}
export default BentoCell
