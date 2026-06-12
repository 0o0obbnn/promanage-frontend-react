import React from 'react'
import type { AIInsight } from './utils'
import { Bot } from 'lucide-react'

interface AIInsightPanelProps {
  insights: AIInsight[]
  onAction?: (insight: AIInsight) => void
}

export const AIInsightPanel: React.FC<AIInsightPanelProps> = ({
  insights = [],
  onAction
}) => {
  return (
    <div className="flex flex-col p-5 bg-zinc-900/40 backdrop-blur-md border border-zinc-800/80 rounded-xl hover:border-zinc-700/50 transition-colors">
      {/* Header */}
      <div className="flex justify-between items-center mb-5">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-indigo-500/10 border border-indigo-500/20 rounded-xl flex items-center justify-center shrink-0">
            <Bot className="w-5 h-5 text-indigo-400" />
          </div>
          <h3 className="text-sm font-semibold text-zinc-200 tracking-wider">HERMES_COPILOT</h3>
        </div>
        <span className="w-2 h-2 rounded-full bg-indigo-500 animate-pulse" />
      </div>

      {/* Insights List */}
      <div className="flex flex-col gap-4">
        {insights.map((insight) => (
          <div
            key={insight.id}
            className={`p-3.5 bg-zinc-900/60 rounded-lg border-l-2 ${
              insight.type === 'danger'
                ? 'border-l-pink-500'
                : insight.type === 'success'
                ? 'border-l-green-500'
                : 'border-l-indigo-500'
            }`}
          >
            <p className="text-xs text-zinc-200 leading-relaxed">{insight.message}</p>
            {onAction && (
              <button
                type="button"
                onClick={() => onAction(insight)}
                className="inline-block mt-2 font-mono text-[10px] text-indigo-400 hover:text-indigo-300 cursor-pointer select-none transition-colors border-none bg-transparent"
              >
                ▸ {insight.actionText}
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
export default AIInsightPanel
