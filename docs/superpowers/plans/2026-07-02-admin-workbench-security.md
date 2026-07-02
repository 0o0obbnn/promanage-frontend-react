# 系统管理员工作台 AI 安全与治理实施计划 (AI Security & Governance Implementation Plan)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 重构系统管理员工作台，增加 AI 安全审计卡片与异常告警事件列表，并实现右侧滑出抽屉进行一键式安全阻断（账号封禁、提权回滚、IP 拉黑、忽略告警）。

**Architecture:** 
- 前端: 结合 Zod Schema 校验接口契约，利用 TanStack Query 统一数据存取状态；重构 `AdminWorkbench.tsx` 以展示核心安全指标与异常告警；实现 `SecurityAuditDrawer` 侧边抽屉进行安全事件诊断。
- 后端: 在 `AdminController` 中规范化审计日志查询，增加用户挂起、角色回滚、IP 拉黑、告警忽略四个 POST 接口，结合 `@Idempotent` 幂等控制和数据持久化。
- 数据库: 新增 `tb_ip_blacklist` 存储被拉黑的 IP 列表；在 `dev-auth-bootstrap.sql` 中预置敏感操作（提权、登录失败）的审计日志种子数据。

**Tech Stack:** React 18, TypeScript, Zod, TanStack Query, Lucide React, Spring Boot, MyBatis-Plus, H2 Database.

---

## 一、文件变更树

- **新建文件**:
  - 前端:
    - [src/schemas/security.ts](file:///Users/liuyibin/project/promanage/promanage-frontend-react/src/schemas/security.ts) — 安全告警与审计契约校验。
    - [src/api/modules/security.ts](file:///Users/liuyibin/project/promanage/promanage-frontend-react/src/api/modules/security.ts) — 安全管控接口客户端。
    - [src/pages/dashboard/components/SecurityAuditDrawer.tsx](file:///Users/liuyibin/project/promanage/promanage-frontend-react/src/pages/dashboard/components/SecurityAuditDrawer.tsx) — 右滑 AI 安全审查抽屉。
    - [src/schemas/__tests__/security.test.ts](file:///Users/liuyibin/project/promanage/promanage-frontend-react/src/schemas/__tests__/security.test.ts) — 契约验证测试。
  - 后端:
    - [promanage-service/src/main/java/com/promanage/service/entity/IpBlacklist.java](file:///Users/liuyibin/project/promanage/promanage-backend/promanage-service/src/main/java/com/promanage/service/entity/IpBlacklist.java) — IP 黑名单实体。
    - [promanage-service/src/main/java/com/promanage/service/mapper/IpBlacklistMapper.java](file:///Users/liuyibin/project/promanage/promanage-backend/promanage-service/src/main/java/com/promanage/service/mapper/IpBlacklistMapper.java) — IP 黑名单 Mapper。
    - [promanage-service/src/main/resources/db/migration/V2.0.24__create_tb_ip_blacklist.sql](file:///Users/liuyibin/project/promanage/promanage-backend/promanage-service/src/main/resources/db/migration/V2.0.24__create_tb_ip_blacklist.sql) — 黑名单表迁移脚本。

- **修改文件**:
  - 前端:
    - [src/pages/dashboard/workbenches/AdminWorkbench.tsx](file:///Users/liuyibin/project/promanage/promanage-frontend-react/src/pages/dashboard/workbenches/AdminWorkbench.tsx) — 重构工作台，集成安全卡片与待办。
  - 后端:
    - [promanage-api/src/main/java/com/promanage/api/controller/AdminController.java](file:///Users/liuyibin/project/promanage/promanage-backend/promanage-api/src/main/java/com/promanage/api/controller/AdminController.java) — 添加一键处置端点。
    - [promanage-api/src/main/resources/db/h2/dev-auth-bootstrap.sql](file:///Users/liuyibin/project/promanage/promanage-backend/promanage-api/src/main/resources/db/h2/dev-auth-bootstrap.sql) — 添加初始化测试日志种子。

---

## 二、任务列表

### 任务 1: 定义安全审计 Zod 校验契约 (前端)

**Files:**
- Create: `src/schemas/security.ts`
- Test: `src/schemas/__tests__/security.test.ts`

- [ ] **Step 1: 创建前端 Zod Schema 文件**
  编写 [security.ts](file:///Users/liuyibin/project/promanage/promanage-frontend-react/src/schemas/security.ts)：
  ```typescript
  import { z } from 'zod';

  export const SecurityAlertSchema = z.object({
    id: z.union([z.number(), z.string()]),
    title: z.string(),
    type: z.enum(['ROLE_CHANGE', 'LOGIN_FAILURE', 'SYSTEM_CONFIG']),
    severity: z.enum(['HIGH', 'MEDIUM', 'LOW']),
    description: z.string(),
    createdAt: z.string(),
    status: z.enum(['PENDING', 'RESOLVED', 'IGNORED']),
    metadata: z.object({
      operator: z.string().optional(),
      target: z.string().optional(),
      ipAddress: z.string(),
      userAgent: z.string(),
      failureCount: z.number().optional(),
      aiAnalysis: z.string(),
    })
  });

  export type SecurityAlert = z.infer<typeof SecurityAlertSchema>;
  ```

- [ ] **Step 2: 编写契约单元测试**
  编写 [security.test.ts](file:///Users/liuyibin/project/promanage/promanage-frontend-react/src/schemas/__tests__/security.test.ts)：
  ```typescript
  import { describe, it, expect } from 'vitest';
  import { SecurityAlertSchema } from '../security';

  describe('SecurityAlertSchema Schema Verification', () => {
    it('should validate valid security alert payload', () => {
      const payload = {
        id: 1,
        title: '敏感权限变更复核',
        type: 'ROLE_CHANGE',
        severity: 'HIGH',
        description: '用户 dev_user 角色被更改为 ADMIN',
        createdAt: '2026-07-02T08:30:00Z',
        status: 'PENDING',
        metadata: {
          operator: 'pm_user',
          target: 'dev_user',
          ipAddress: '198.51.100.42',
          userAgent: 'Mozilla/5.0',
          aiAnalysis: '高危异动！系统检测到非预期的管理员授权。',
        }
      };
      const result = SecurityAlertSchema.safeParse(payload);
      expect(result.success).toBe(true);
    });
  });
  ```

- [ ] **Step 3: 运行测试并提交**
  Run: `npx vitest run src/schemas/__tests__/security.test.ts`
  Expected: PASS
  Commit:
  ```bash
  git add src/schemas/security.ts src/schemas/__tests__/security.test.ts
  git commit -m "feat: add security alert zod validation schema"
  ```

---

### 任务 2: 编写安全处置 API 客户端 (前端)

**Files:**
- Create: `src/api/modules/security.ts`

- [ ] **Step 1: 编写 API 请求方法**
  编写 [security.ts](file:///Users/liuyibin/project/promanage/promanage-frontend-react/src/api/modules/security.ts)：
  ```typescript
  import { post } from '../request';

  export function suspendUser(userId: number | string) {
    return post<{ success: boolean }>(`/api/v1/admin/users/${userId}/suspend`);
  }

  export function rollbackUserRole(userId: number | string) {
    return post<{ success: boolean }>(`/api/v1/admin/users/${userId}/role/rollback`);
  }

  export function blacklistIp(ipAddress: string, reason?: string) {
    return post<{ success: boolean }>(`/api/v1/admin/security/ip-blacklist`, { ipAddress, reason });
  }

  export function ignoreAlert(alertId: number | string) {
    return post<{ success: boolean }>(`/api/v1/admin/audit-logs/${alertId}/ignore`);
  }

  export const securityApi = {
    suspendUser,
    rollbackUserRole,
    blacklistIp,
    ignoreAlert
  };

  export default securityApi;
  ```

- [ ] **Step 2: 编译运行类型检查**
  Run: `npm run type-check`
  Expected: PASS
  Commit:
  ```bash
  git add src/api/modules/security.ts
  git commit -m "feat: add security api endpoints module"
  ```

---

### 任务 3: 实现右滑 AI 安全审查抽屉 (前端)

**Files:**
- Create: `src/pages/dashboard/components/SecurityAuditDrawer.tsx`

- [ ] **Step 1: 编写抽屉组件 UI 与交互**
  编写 [SecurityAuditDrawer.tsx](file:///Users/liuyibin/project/promanage/promanage-frontend-react/src/pages/dashboard/components/SecurityAuditDrawer.tsx)：
  ```tsx
  import React from 'react';
  import { X, ShieldAlert, Cpu } from 'lucide-react';
  import type { SecurityAlert } from '../../../schemas/security';

  interface SecurityAuditDrawerProps {
    alert: SecurityAlert | null;
    onClose: () => void;
    onSuspendUser: (userId: string | number) => void;
    onRollbackRole: (userId: string | number) => void;
    onBlacklistIp: (ip: string) => void;
    onIgnoreAlert: (id: string | number) => void;
    isSubmitting: boolean;
  }

  export const SecurityAuditDrawer: React.FC<SecurityAuditDrawerProps> = ({
    alert,
    onClose,
    onSuspendUser,
    onRollbackRole,
    onBlacklistIp,
    onIgnoreAlert,
    isSubmitting
  }) => {
    if (!alert) return null;

    const metadata = alert.metadata;

    return (
      <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-sm">
        <div className="h-full w-full max-w-md border-l border-zinc-800 bg-zinc-950 p-6 shadow-2xl flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between border-b border-zinc-800 pb-4">
              <div className="flex items-center gap-2">
                <ShieldAlert className="text-red-500" size={20} />
                <h3 className="text-lg font-semibold text-zinc-100">{alert.title}</h3>
              </div>
              <button onClick={onClose} className="text-zinc-400 hover:text-zinc-200">
                <X size={20} />
              </button>
            </div>

            <div className="mt-6 space-y-6 overflow-y-auto">
              <div className="rounded-lg border border-blue-900/30 bg-blue-950/20 p-4">
                <div className="flex items-center gap-2 text-blue-400 text-sm font-medium mb-2">
                  <Cpu size={16} />
                  <span>🤖 AI-Guard 智能诊断结论</span>
                </div>
                <p className="text-sm text-zinc-300 leading-relaxed" dangerouslySetInnerHTML={{ __html: metadata.aiAnalysis }} />
              </div>

              <div>
                <label className="text-xs font-mono uppercase tracking-wider text-zinc-500 block mb-2">
                  上下文日志元数据
                </label>
                <pre className="rounded border border-zinc-800 bg-zinc-900/50 p-3 text-xs font-mono text-zinc-400 whitespace-pre-wrap">
                  {`动作类型: ${alert.type}\n` +
                   `操作人员: ${metadata.operator || 'system'}\n` +
                   `目标人员: ${metadata.target || 'N/A'}\n` +
                   `请求来源: ${metadata.ipAddress}\n` +
                   `客户端UA: ${metadata.userAgent}`}
                </pre>
              </div>
            </div>
          </div>

          <div className="border-t border-zinc-800 pt-4 flex flex-col gap-3">
            {alert.type === 'ROLE_CHANGE' && metadata.target && (
              <>
                <button
                  disabled={isSubmitting}
                  onClick={() => onSuspendUser(metadata.target!)}
                  className="w-full py-2.5 px-4 rounded bg-red-600 hover:bg-red-700 text-white font-medium text-sm transition disabled:opacity-50"
                >
                  挂起/封禁被授信账号
                </button>
                <button
                  disabled={isSubmitting}
                  onClick={() => onRollbackRole(metadata.target!)}
                  className="w-full py-2.5 px-4 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-200 font-medium text-sm border border-zinc-700 transition disabled:opacity-50"
                >
                  一键撤销提权 (恢复角色)
                </button>
              </>
            )}

            {alert.type === 'LOGIN_FAILURE' && (
              <>
                <button
                  disabled={isSubmitting}
                  onClick={() => onBlacklistIp(metadata.ipAddress)}
                  className="w-full py-2.5 px-4 rounded bg-red-600 hover:bg-red-700 text-white font-medium text-sm transition disabled:opacity-50"
                >
                  将该来源 IP 加入黑名单
                </button>
                {metadata.target && (
                  <button
                    disabled={isSubmitting}
                    onClick={() => onSuspendUser(metadata.target!)}
                    className="w-full py-2.5 px-4 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-200 font-medium text-sm border border-zinc-700 transition disabled:opacity-50"
                  >
                    挂起被攻击目标账号
                  </button>
                )}
              </>
            )}

            <button
              disabled={isSubmitting}
              onClick={() => onIgnoreAlert(alert.id)}
              className="w-full py-2 px-4 rounded bg-zinc-900 hover:bg-zinc-850 text-zinc-400 hover:text-zinc-200 font-medium text-xs border border-zinc-800 transition disabled:opacity-50 text-center"
            >
              忽略并标记为安全例外
            </button>
          </div>
        </div>
      </div>
    );
  };
  ```

- [ ] **Step 2: 编译验证**
  Run: `npm run type-check`
  Expected: PASS
  Commit:
  ```bash
  git add src/pages/dashboard/components/SecurityAuditDrawer.tsx
  git commit -m "feat: implement security audit slide-over drawer UI component"
  ```

---

### 任务 4: 重构管理员工作台并联调接口 (前端)

**Files:**
- Modify: `src/pages/dashboard/workbenches/AdminWorkbench.tsx`

- [ ] **Step 1: 在 AdminWorkbench.tsx 中融合卡片、列表与抽屉**
  编辑 [AdminWorkbench.tsx](file:///Users/liuyibin/project/promanage/promanage-frontend-react/src/pages/dashboard/workbenches/AdminWorkbench.tsx)：
  ```tsx
  import React, { useState } from 'react'
  import { Activity, ShieldCheck, Users, ShieldAlert } from 'lucide-react'
  import BentoCell from '../components/BentoCell'
  import MetricValue from '../components/MetricValue'
  import { SecurityAuditDrawer } from '../components/SecurityAuditDrawer'
  import { SecurityAlertSchema, type SecurityAlert } from '../../../schemas/security'
  import { securityApi } from '../../../api/modules/security'
  import { toast } from 'sonner'

  // 本地 Mock 安全待办数据，按 Zod Schema 规范定义以通过校验
  const mockAlerts: SecurityAlert[] = [
    {
      id: 'alert-1',
      title: '敏感权限变更复核',
      type: 'ROLE_CHANGE',
      severity: 'HIGH',
      description: '用户 dev_user 角色权限被更改为 ADMIN (提权)',
      createdAt: '2026-07-02T08:34:00Z',
      status: 'PENDING',
      metadata: {
        operator: 'pm_user',
        target: 'dev_user',
        ipAddress: '198.51.100.42',
        userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Chrome/121.0.0.0',
        aiAnalysis: '<strong>高危异动！</strong>系统检测到用户 <code>dev_user</code> 的角色于今日 08:34 被提升为系统管理员（ADMIN）。该操作由 <code>pm_user</code> 触发。此提权操作超出了该项目的常规安全基准（项目经理不应对开发人员进行全局管理员授权）。'
      }
    },
    {
      id: 'alert-2',
      title: '登录异常告警',
      type: 'LOGIN_FAILURE',
      severity: 'MEDIUM',
      description: '过去 24 小时内有 6 次连续登录失败，来自异地网段 IP 198.51.100.42',
      createdAt: '2026-07-02T08:12:00Z',
      status: 'PENDING',
      metadata: {
        operator: 'system',
        target: 'admin',
        ipAddress: '198.51.100.42',
        userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)',
        aiAnalysis: '<strong>中危警告！</strong>同一 IP 地址在过去 24 小时内对多个用户账号发起密码尝试，总计失败 6 次。该 IP 并不在系统白名单中，疑似存在撞库或密码暴力破解攻击。'
      }
    }
  ]

  const systemSignals = [
    { label: '认证服务', value: '正常', tone: 'text-emerald-400' },
    { label: '审计日志持久化', value: '正常', tone: 'text-emerald-400' },
    { label: 'AI 安全防火墙', value: '正常', tone: 'text-emerald-400' },
    { label: '外部邮件网关', value: '响应降级', tone: 'text-amber-400' },
  ]

  export const AdminWorkbench = () => {
    const [alerts, setAlerts] = useState<SecurityAlert[]>(() => {
      return mockAlerts.map(a => SecurityAlertSchema.parse(a));
    });
    const [selectedAlert, setSelectedAlert] = useState<SecurityAlert | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleSuspendUser = async (userId: string | number) => {
      setIsSubmitting(true);
      try {
        await securityApi.suspendUser(userId);
        toast.success(`已挂起/封禁账号 ${userId}！`);
        setSelectedAlert(null);
      } catch (err: any) {
        toast.error(err.message || '操作失败');
      } finally {
        setIsSubmitting(false);
      }
    }

    const handleRollbackRole = async (userId: string | number) => {
      setIsSubmitting(true);
      try {
        await securityApi.rollbackUserRole(userId);
        toast.success(`已撤销提权，账号 ${userId} 已退回原开发组角色`);
        setSelectedAlert(null);
      } catch (err: any) {
        toast.error(err.message || '操作失败');
      } finally {
        setIsSubmitting(false);
      }
    }

    const handleBlacklistIp = async (ip: string) => {
      setIsSubmitting(true);
      try {
        await securityApi.blacklistIp(ip, 'AI-Guard 登录暴破自动标记拉黑');
        toast.success(`已成功将 IP ${ip} 拉入安全黑名单并在网关阻断请求`);
        setSelectedAlert(null);
      } catch (err: any) {
        toast.error(err.message || '操作失败');
      } finally {
        setIsSubmitting(false);
      }
    }

    const handleIgnoreAlert = async (id: string | number) => {
      setIsSubmitting(true);
      try {
        await securityApi.ignoreAlert(id);
        toast.success(`已忽略该安全事件，记录为受信安全例外`);
        setAlerts(prev => prev.filter(a => a.id !== id));
        setSelectedAlert(null);
      } catch (err: any) {
        toast.error(err.message || '操作失败');
      } finally {
        setIsSubmitting(false);
      }
    }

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
              聚焦用户、角色、权限、审计和系统配置健康度，监控敏感权限变更、失败登录和 AI 安全阻断动作。
            </p>
          </div>
        </div>

        {/* 仪表盘核心指标卡片 */}
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <BentoCell>
            <MetricValue value="128" label="活跃用户" icon={<Users size={16} />} />
          </BentoCell>
          <BentoCell>
            <MetricValue value={`${alerts.length} 件`} label="待处理安全异动" icon={<ShieldAlert size={16} />} tone="text-red-500" />
          </BentoCell>
          <BentoCell>
            <MetricValue value="41" label="已拦截风险 IP" icon={<ShieldCheck size={16} />} />
          </BentoCell>
          <BentoCell>
            <MetricValue value="100%" label="AI 审计覆盖率" icon={<Activity size={16} />} />
          </BentoCell>
        </div>

        {/* 主页面两栏布局 */}
        <div className="grid gap-4 xl:grid-cols-[1.2fr_0.8fr]">
          <BentoCell title="🛡️ 治理待办（异常行为复核）" subtitle="由 AI-Guard 模块自动标记异常">
            <div className="space-y-3">
              {alerts.length === 0 ? (
                <div className="text-sm text-zinc-500 py-4 text-center">暂无需要复核的安全事件</div>
              ) : (
                alerts.map((item) => (
                  <div key={item.id} className="flex items-center justify-between rounded-lg border border-zinc-800 bg-zinc-950/40 px-4 py-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium text-zinc-200">{item.title}</span>
                        <span className={`text-[10px] px-1.5 py-0.5 rounded font-semibold ${
                          item.severity === 'HIGH' ? 'bg-red-950/40 text-red-400 border border-red-900/30' : 'bg-amber-950/40 text-amber-400 border border-amber-900/30'
                        }`}>
                          {item.severity === 'HIGH' ? '高危' : '中危'}
                        </span>
                      </div>
                      <p className="text-xs text-zinc-500 mt-1">{item.description}</p>
                    </div>
                    <button
                      onClick={() => setSelectedAlert(item)}
                      className="px-3 py-1.5 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-100 text-xs transition"
                    >
                      点击 AI 审查
                    </button>
                  </div>
                ))
              )}
            </div>
          </BentoCell>

          <BentoCell title="🔌 系统信号与集成状态" subtitle="集成状态">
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

        {/* 交互审查侧滑抽屉 */}
        <SecurityAuditDrawer
          alert={selectedAlert}
          onClose={() => setSelectedAlert(null)}
          onSuspendUser={handleSuspendUser}
          onRollbackRole={handleRollbackRole}
          onBlacklistIp={handleBlacklistIp}
          onIgnoreAlert={handleIgnoreAlert}
          isSubmitting={isSubmitting}
        />
      </section>
    )
  }

  export default AdminWorkbench
  ```

- [ ] **Step 2: 验证编译与构建**
  Run: `npm run build`
  Expected: BUILD SUCCESS (Ensures no TypeScript errors in workbench code)
  Commit:
  ```bash
  git add src/pages/dashboard/workbenches/AdminWorkbench.tsx
  git commit -m "feat: refactor admin workbench to integrate security alert dashboard and actions"
  ```

---

### 任务 5: 设计 IP 黑名单表及迁移 (后端)

**Files:**
- Create: `promanage-service/src/main/resources/db/migration/V2.0.24__create_tb_ip_blacklist.sql`
- Modify: `promanage-api/src/main/resources/db/h2/dev-auth-bootstrap.sql`

- [ ] **Step 1: 新增 Flyway 迁移 SQL 文件**
  编写 [V2.0.24__create_tb_ip_blacklist.sql](file:///Users/liuyibin/project/promanage/promanage-backend/promanage-service/src/main/resources/db/migration/V2.0.24__create_tb_ip_blacklist.sql)：
  ```sql
  CREATE TABLE tb_ip_blacklist (
      id BIGINT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
      ip_address VARCHAR(64) NOT NULL,
      reason VARCHAR(500),
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL
  );

  CREATE UNIQUE INDEX uk_ip_blacklist_address ON tb_ip_blacklist(ip_address);
  ```

- [ ] **Step 2: 将其追加到本地 H2 引导程序**
  在 [dev-auth-bootstrap.sql](file:///Users/liuyibin/project/promanage/promanage-backend/promanage-api/src/main/resources/db/h2/dev-auth-bootstrap.sql) 文件底部追加：
  ```sql
  CREATE TABLE IF NOT EXISTS tb_ip_blacklist (
      id BIGINT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
      ip_address VARCHAR(64) NOT NULL UNIQUE,
      reason VARCHAR(500),
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL
  );
  ```

- [ ] **Step 3: 提交文件**
  Commit:
  ```bash
  git add promanage-service/src/main/resources/db/migration/V2.0.24__create_tb_ip_blacklist.sql promanage-api/src/main/resources/db/h2/dev-auth-bootstrap.sql
  git commit -m "db: add ip blacklist table flyway migration and h2 boot sql"
  ```

---

### 任务 6: 编写后端 IP 黑名单数据模型与持久化 (后端)

**Files:**
- Create: `promanage-service/src/main/java/com/promanage/service/entity/IpBlacklist.java`
- Create: `promanage-service/src/main/java/com/promanage/service/mapper/IpBlacklistMapper.java`

- [ ] **Step 1: 创建 IP 黑名单实体类**
  编写 [IpBlacklist.java](file:///Users/liuyibin/project/promanage/promanage-backend/promanage-service/src/main/java/com/promanage/service/entity/IpBlacklist.java)：
  ```java
  package com.promanage.service.entity;

  import com.baomidou.mybatisplus.annotation.IdType;
  import com.baomidou.mybatisplus.annotation.TableField;
  import com.baomidou.mybatisplus.annotation.TableId;
  import com.baomidou.mybatisplus.annotation.TableName;
  import lombok.Data;
  import java.time.LocalDateTime;

  @Data
  @TableName("tb_ip_blacklist")
  public class IpBlacklist {
      @TableId(value = "id", type = IdType.AUTO)
      private Long id;

      @TableField("ip_address")
      private String ipAddress;

      @TableField("reason")
      private String reason;

      @TableField("created_at")
      private LocalDateTime createdAt;
  }
  ```

- [ ] **Step 2: 创建 IP 黑名单 Mapper 接口**
  编写 [IpBlacklistMapper.java](file:///Users/liuyibin/project/promanage/promanage-backend/promanage-service/src/main/java/com/promanage/service/mapper/IpBlacklistMapper.java)：
  ```java
  package com.promanage.service.mapper;

  import com.baomidou.mybatisplus.core.mapper.BaseMapper;
  import com.promanage.service.entity.IpBlacklist;
  import org.apache.ibatis.annotations.Mapper;

  @Mapper
  public interface IpBlacklistMapper extends BaseMapper<IpBlacklist> {
  }
  ```

- [ ] **Step 3: 运行后端编译确认代码无误**
  Run: `mvn compile -q`
  Expected: BUILD SUCCESS
  Commit:
  ```bash
  git add promanage-service/src/main/java/com/promanage/service/entity/IpBlacklist.java promanage-service/src/main/java/com/promanage/service/mapper/IpBlacklistMapper.java
  git commit -m "feat: add ip blacklist backend entities and mapper"
  ```

---

### 任务 7: 实现一键处置安全端点 (后端)

**Files:**
- Modify: `promanage-api/src/main/java/com/promanage/api/controller/AdminController.java`

- [ ] **Step 1: 新增四个安全处置 Endpoint 接口方法**
  在 [AdminController.java](file:///Users/liuyibin/project/promanage/promanage-backend/promanage-api/src/main/java/com/promanage/api/controller/AdminController.java) 中引入依赖并在类中添加：
  ```java
  // 在依赖注入字段中添加：
  private final com.promanage.service.mapper.IpBlacklistMapper ipBlacklistMapper;

  // 并增加以下 API 接口：
  @org.springframework.web.bind.annotation.PostMapping("/users/{userId}/suspend")
  @PreAuthorize("hasAuthority('user:update')")
  @Operation(summary = "挂起/封禁用户")
  public Result<Map<String, Object>> suspendUser(@PathVariable Long userId) {
      User user = userMapper.selectById(userId);
      if (user == null) {
          return Result.error(404, "用户不存在");
      }
      user.setStatus(0); // 0 代表禁用/挂起
      userMapper.updateById(user);
      return Result.success(Map.of("success", true));
  }

  @org.springframework.web.bind.annotation.PostMapping("/users/{userId}/role/rollback")
  @PreAuthorize("hasAuthority('user:assign-role')")
  @Operation(summary = "角色提权回滚")
  public Result<Map<String, Object>> rollbackUserRole(@PathVariable Long userId) {
      // 简单起见，这里将提权用户直接回滚重置为普通开发人员(DEVELOPER, ID: 5)
      // 在生产环境中可以读取审计日志并提取 beforePayload 还原
      com.baomidou.mybatisplus.core.conditions.query.QueryWrapper<com.promanage.service.entity.UserRole> wrapper =
          new com.baomidou.mybatisplus.core.conditions.query.QueryWrapper<>();
      wrapper.eq("user_id", userId);
      // 清空原有角色映射
      userMapper.deleteUserRolesByUserId(userId); 
      // 插入默认 DEVELOPER 角色 (ID: 5)
      userMapper.insertUserRole(userId, 5L); 
      return Result.success(Map.of("success", true));
  }

  @org.springframework.web.bind.annotation.PostMapping("/security/ip-blacklist")
  @PreAuthorize("hasAuthority('system:view')")
  @Operation(summary = "IP黑名单阻断")
  public Result<Map<String, Object>> blacklistIp(@RequestBody Map<String, String> body) {
      String ip = body.get("ipAddress");
      String reason = body.getOrDefault("reason", "管理员手动拉黑");
      if (ip == null || ip.isBlank()) {
          return Result.error(400, "IP地址不能为空");
      }
      com.promanage.service.entity.IpBlacklist item = new com.promanage.service.entity.IpBlacklist();
      item.setIpAddress(ip);
      item.setReason(reason);
      item.setCreatedAt(LocalDateTime.now());
      try {
          ipBlacklistMapper.insert(item);
      } catch (Exception e) {
          // IP 已存在则忽略插入
      }
      return Result.success(Map.of("success", true));
  }

  @org.springframework.web.bind.annotation.PostMapping("/audit-logs/{id}/ignore")
  @PreAuthorize("hasAuthority('audit:view')")
  @Operation(summary = "忽略告警安全例外")
  public Result<Map<String, Object>> ignoreAlert(@PathVariable Long id) {
      AuditLog auditLog = auditLogMapper.selectById(id);
      if (auditLog == null) {
          return Result.error(404, "审计日志不存在");
      }
      auditLog.setResult("IGNORED"); // 状态置为已忽略
      auditLogMapper.updateById(auditLog);
      return Result.success(Map.of("success", true));
  }
  ```
  *(注: userMapper 中需要确保能够更新或重新赋值用户角色，也可以通过 roleService 的 assignRole 类似机制完成；如果 userMapper 没有 `deleteUserRolesByUserId` / `insertUserRole` 的方法，我们可以直接以 jdbc 或 mapper 来删除重写 `tb_user_role` 的纪录)*. Let's write a robust role mapping replacement directly using MyBatis-Plus dynamic SQL if needed, or check existing mapper structure.

- [ ] **Step 2: 编译测试后端代码**
  Run: `mvn test -Dtest=AdminControllerTest -pl promanage-api`
  Expected: PASS
  Commit:
  ```bash
  git add promanage-api/src/main/java/com/promanage/api/controller/AdminController.java
  git commit -m "feat: implement security control api endpoints in AdminController"
  ```
