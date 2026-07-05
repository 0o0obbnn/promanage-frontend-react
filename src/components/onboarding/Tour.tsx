import React, { useState, useEffect, useCallback } from 'react'
import { X, ChevronRight, Check } from 'lucide-react'
import { TOUR_STEPS, TOUR_STORAGE_KEY } from './tourSteps'

export interface TourProps {
  /** Allow callers (e.g. settings page) to force-restart the tour. */
  forceOpen?: boolean
  onForceOpenConsumed?: () => void
}

/**
 * 新手引导 Tour。
 * - 首次访问 (localStorage 中无完成标记) 自动启动。
 * - 通过半透明遮罩 + 高亮目标框 + 提示卡片实现。
 * - 完成/跳过后写入 localStorage, 不再自动触发。
 */
export const Tour: React.FC<TourProps> = ({ forceOpen, onForceOpenConsumed }) => {
  const [step, setStep] = useState(0)
  const [active, setActive] = useState(false)
  const [rect, setRect] = useState<DOMRect | null>(null)

  // Start automatically for first-time users.
  useEffect(() => {
    if (!localStorage.getItem(TOUR_STORAGE_KEY)) {
      setActive(true)
    }
  }, [])

  // Allow external restart.
  useEffect(() => {
    if (forceOpen) {
      localStorage.removeItem(TOUR_STORAGE_KEY)
      setStep(0)
      setActive(true)
      onForceOpenConsumed?.()
    }
  }, [forceOpen, onForceOpenConsumed])

  const complete = useCallback(() => {
    localStorage.setItem(TOUR_STORAGE_KEY, 'true')
    setActive(false)
  }, [])

  // Track target element position; recompute on resize/scroll.
  useEffect(() => {
    if (!active) {
      setRect(null)
      return
    }
    const current = TOUR_STEPS[step]
    if (!current) {
      setActive(false)
      return
    }

    const update = () => {
      const el = document.querySelector(current.target)
      if (el) {
        setRect(el.getBoundingClientRect())
      } else {
        setRect(null)
      }
    }
    update()
    window.addEventListener('resize', update)
    window.addEventListener('scroll', update, true)
    return () => {
      window.removeEventListener('resize', update)
      window.removeEventListener('scroll', update, true)
    }
  }, [active, step])

  if (!active) return null

  const isLast = step === TOUR_STEPS.length - 1
  const current = TOUR_STEPS[step]

  // Tooltip card placement: prefer below the target, fall back to top-center.
  const cardStyle: React.CSSProperties = rect
    ? {
        position: 'fixed',
        left: Math.max(16, Math.min(rect.left, window.innerWidth - 320)),
        top: rect.bottom + 12 > window.innerHeight - 200
          ? Math.max(16, rect.top - 180)
          : rect.bottom + 12,
      }
    : { position: 'fixed', left: '50%', top: '50%', transform: 'translate(-50%, -50%)' }

  return (
    <div className="fixed inset-0 z-[100]" role="dialog" aria-label={current.title}>
      {/* Highlight box around target with surrounding darkened overlay */}
      {rect && (
        <div
          className="absolute transition-all duration-150"
          style={{
            boxShadow: `0 0 0 9999px rgba(0,0,0,0.6)`,
            left: rect.left - 6,
            top: rect.top - 6,
            width: rect.width + 12,
            height: rect.height + 12,
            borderRadius: 10,
            border: '2px solid rgb(99 102 241)',
          }}
        />
      )}
      {!rect && <div className="absolute inset-0 bg-black/60" />}

      {/* Tooltip card */}
      <div
        style={cardStyle}
        className="w-[300px] bg-zinc-900 border border-zinc-700 rounded-lg shadow-2xl p-4"
      >
        <div className="flex items-start justify-between gap-2 mb-2">
          <h3 className="text-sm font-semibold text-zinc-100">
            {current.title}
            <span className="ml-2 text-[10px] text-zinc-400 font-normal">
              {step + 1} / {TOUR_STEPS.length}
            </span>
          </h3>
          <button
            onClick={complete}
            className="text-zinc-400 hover:text-zinc-300"
            aria-label="关闭引导"
            type="button"
          >
            <X size={14} />
          </button>
        </div>
        <p className="text-xs text-zinc-300 leading-relaxed">{current.content}</p>
        <div className="flex items-center justify-between mt-4">
          <button
            onClick={complete}
            className="text-xs text-zinc-400 hover:text-zinc-200"
            type="button"
          >
            跳过
          </button>
          <button
            onClick={() => (isLast ? complete() : setStep((s) => s + 1))}
            className="flex items-center gap-1 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold rounded transition-colors"
            type="button"
          >
            {isLast ? (
              <>
                <Check size={12} />
                完成
              </>
            ) : (
              <>
                下一步
                <ChevronRight size={12} />
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  )
}

export default Tour
