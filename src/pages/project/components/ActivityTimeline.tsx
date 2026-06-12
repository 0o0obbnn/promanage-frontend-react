import React from 'react'
import type { TimelineEvent } from './utils'

interface ActivityTimelineProps {
  events: TimelineEvent[]
}

export const ActivityTimeline: React.FC<ActivityTimelineProps> = ({ events = [] }) => {
  return (
    <div className="flex flex-col p-5 bg-zinc-900/40 backdrop-blur-md border border-zinc-800/80 rounded-xl hover:border-zinc-700/50 transition-colors">
      <div className="text-[10px] font-mono text-zinc-400 tracking-widest uppercase mb-5 select-none">
        ACTIVITY_TIMELINE
      </div>

      <div className="flex flex-col gap-5 relative">
        {events.map((event, index) => (
          <div key={event.id} className="flex gap-3 relative">
            {/* Timeline Dot & vertical Line */}
            <div className="flex flex-col items-center shrink-0 w-6 relative">
              <span
                className="w-2 h-2 rounded-full z-10 mt-1.5"
                style={{ backgroundColor: event.dotColor }}
              />
              {index < events.length - 1 && (
                <span className="absolute top-4 bottom-[-24px] left-1/2 -translate-x-1/2 w-[1px] bg-zinc-800/80" />
              )}
            </div>

            {/* Content info */}
            <div className="flex flex-col gap-1 min-w-0">
              <span className="text-[9px] font-mono text-zinc-500 tracking-wider">
                {event.time} · {event.type}
              </span>
              <p className="text-xs text-zinc-300 leading-normal">
                {event.user && (
                  <span className="font-semibold mr-1" style={{ color: event.userColor }}>
                    {event.user}
                  </span>
                )}
                {event.type === '更新' && '更新了 '}
                {event.type === '预警' && '触发 '}
                {event.type === '缺陷' && '提交了 3 个 P0 级别缺陷在 '}
                {event.type === '交付' && '项目 '}
                {event.type === '系统' && '生成了上周研发效能报告 '}
                
                {event.projectName && (
                  <span className="text-indigo-400 font-medium ml-0.5">
                    {event.projectName}
                  </span>
                )}
                {event.projectName && event.type === '更新' && ' 的需求文档'}
                {event.projectName && event.type === '预警' && ' 项目延期风险提示'}
                {event.projectName && event.type === '交付' && ' 通过第一阶段里程碑审查'}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
export default ActivityTimeline
