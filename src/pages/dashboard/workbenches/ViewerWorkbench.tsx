import React from 'react'
import { Eye, FileText, ListChecks, Radio } from 'lucide-react'
import BentoCell from '../components/BentoCell'
import MetricValue from '../components/MetricValue'

const readOnlySections = [
  { title: '可查看项目', value: '8', icon: <Radio size={16} /> },
  { title: '可查看文档', value: '42', icon: <FileText size={16} /> },
  { title: '可查看任务', value: '19', icon: <ListChecks size={16} /> },
]

export const ViewerWorkbench = () => {
  return (
    <section className="space-y-6" aria-label="只读工作台">
      <div>
        <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-zinc-500">
          READ ONLY
        </p>
        <h1 className="mt-2 text-2xl font-semibold tracking-wide text-zinc-100">
          只读工作台
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-zinc-400">
          Viewer 只查看授权范围内的项目、文档和任务，不承载开发工作流或写操作。
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {readOnlySections.map((section) => (
          <BentoCell key={section.title}>
            <MetricValue value={section.value} label={section.title} icon={section.icon} />
          </BentoCell>
        ))}
      </div>

      <BentoCell title="访问边界" subtitle="权限由后端授权与资源归属决定">
        <div className="flex items-start gap-3 rounded-lg border border-zinc-800 bg-zinc-950/40 p-4">
          <Eye size={18} className="mt-0.5 shrink-0 text-indigo-400" />
          <p className="text-sm leading-6 text-zinc-400">
            当前身份仅用于查看已授权内容。创建、编辑、删除、审批和导出等动作不会出现在此工作台。
          </p>
        </div>
      </BentoCell>
    </section>
  )
}

export default ViewerWorkbench
