import React from 'react'
import { Activity, KeyRound, ShieldCheck, Users } from 'lucide-react'
import BentoCell from '../components/BentoCell'
import MetricValue from '../components/MetricValue'

const systemSignals = [
  { label: '认证服务', value: '正常', tone: 'text-emerald-400' },
  { label: '审计写入', value: '正常', tone: 'text-emerald-400' },
  { label: '搜索索引', value: '待复核', tone: 'text-amber-400' },
  { label: '外部通知', value: '降级', tone: 'text-amber-400' },
]

const governanceQueue = [
  { title: '敏感权限变更复核', meta: '2 项待确认' },
  { title: '失败登录异常', meta: '过去 24 小时 6 次' },
  { title: '角色权限矩阵巡检', meta: '本周未完成' },
]

export const AdminWorkbench = () => {
  return (
    <section className="space-y-6" aria-label="系统管理员工作台">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-zinc-500">
            SYSTEM ADMIN
          </p>
          <h1 className="mt-2 text-2xl font-semibold tracking-wide text-zinc-100">
            系统管理员工作台
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-zinc-400">
            聚焦用户、角色、权限、审计和系统配置健康度，不进入 PM、Dev、QA 的业务任务流。
          </p>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <BentoCell>
          <MetricValue value="128" label="活跃用户" icon={<Users size={16} />} />
        </BentoCell>
        <BentoCell>
          <MetricValue value="14" label="角色模板" icon={<KeyRound size={16} />} />
        </BentoCell>
        <BentoCell>
          <MetricValue value="6" label="审计异常" icon={<ShieldCheck size={16} />} trend={{ value: '+2', direction: 'up' }} />
        </BentoCell>
        <BentoCell>
          <MetricValue value="91%" label="配置健康度" icon={<Activity size={16} />} trend={{ value: '-3%', direction: 'down' }} />
        </BentoCell>
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.2fr_0.8fr]">
        <BentoCell title="治理待办" subtitle="只显示系统管理动作">
          <div className="space-y-3">
            {governanceQueue.map((item) => (
              <div key={item.title} className="flex items-center justify-between rounded-lg border border-zinc-800 bg-zinc-950/40 px-4 py-3">
                <span className="text-sm font-medium text-zinc-200">{item.title}</span>
                <span className="font-mono text-xs text-zinc-500">{item.meta}</span>
              </div>
            ))}
          </div>
        </BentoCell>

        <BentoCell title="系统信号" subtitle="集成状态">
          <div className="space-y-3">
            {systemSignals.map((signal) => (
              <div key={signal.label} className="flex items-center justify-between border-b border-zinc-800/70 pb-3 last:border-b-0 last:pb-0">
                <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-zinc-500">{signal.label}</span>
                <span className={`text-sm font-semibold ${signal.tone}`}>{signal.value}</span>
              </div>
            ))}
          </div>
        </BentoCell>
      </div>
    </section>
  )
}

export default AdminWorkbench
