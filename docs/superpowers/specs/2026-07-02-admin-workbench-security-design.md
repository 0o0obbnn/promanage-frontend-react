# 系统管理员工作台 AI 安全与治理设计规范 (AI Security & Governance Design)

> **一句话**: 针对系统管理员工作台的 AI 安全与治理升级，采用右侧滑出抽屉进行 AI 安全诊断，并提供快捷的一键阻断与回滚能力，解决管理员在敏感行为复核与事件处置上的效能和安全瓶颈。
> **状态**: 已批准 / 2026-07-02
> **核心决策**: 采用 **AI 阻断优先（AI-Blocking First）** 路径，允许管理员在抽屉中直接执行封禁、回滚、拉黑等一键处置操作，不通过多级审批流。

---

## 一、设计目标与用户体验 (UX)

### 1.1 场景与痛点
作为系统管理员，日常职责在于监控整个系统的安全健康状况，特别是敏感权限变更和频繁失败的恶意登录尝试。
- **痛点**: 当前的审计日志是静态表格，管理员需要手动核对 IP 归属地、用户角色、提权路径，分析安全事件的耗时极长。
- **解法**: 引入 **AI-Guard 智能审计引擎** 自动标记高危、中危事件，点击直接打开右侧滑出抽屉，显示 AI 智能诊断结论、上下文日志分析以及基于 AI 推荐的快速防御操作。

### 1.2 关键指标定义 (Metric Cards)
系统顶部展示 4 个代表安全治理大盘状态的卡片：
1. **活跃用户 (Active Users)**: 统计当前系统在线 and 近期活跃的用户总量。
2. **待处理安全异动 (Pending Security Incidents)**: 当前未被管理员复核的异常提权或登录事件总数。
3. **已拦截风险 IP (Blocked IPs)**: 被系统或 AI-Guard 拦截的恶意 IP 总数。
4. **AI 审计覆盖率 (AI Audit Coverage)**: 被 AI 规则和日志模型实时扫描的接口与事件覆盖率。

---

## 二、界面排版与交互逻辑 (UI/UX)

### 2.1 主体排版
页面分为两栏结构：
- **左侧 (60% 宽度)**: **治理待办 (异常行为复核)** 面板，展示由 AI-Guard 触发的安全告警事件。
  - 卡片项包含：告警标题、风险等级标签（`高危` / `中危`）、简要描述。
  - 交互触发：点击 "点击 AI 审查" 按钮，从页面右侧滑出抽屉。
- **右侧 (40% 宽度)**: **系统信号与集成状态** 面板，展示底层安全基础设施（如认证服务、审计日志写入、外部网关等）的集成状态（正常、待复核、降级等）。

### 2.2 右侧滑出抽屉 (Slide-over Drawer)
抽屉在屏幕右侧滑出，包含三个核心区域：
1. **头部**: 告警事件类型及关闭按钮。
2. **身体 (AI-Guard 智能诊断结论)**:
   - 包含 AI 生成的自然语言诊断文本（例如分析为何是提权、建议采取何种操作）。
   - 上下文日志元数据展示（以 Monospace 字体展示操作的详细日志，如请求 IP、目标 ID、UA 等）。
3. **底部 (处置动作栏)**:
   - **高危提权行为**: 提供 "挂起/封禁用户账号"、"一键撤销提权 (恢复角色)"、"忽略并标记为受信例外" 等操作按钮。
   - **异常登录失败**: 提供 "将该来源 IP 加入黑名单"、"强制目标账号重置改密"、"忽略并标记为受信网段" 等操作按钮。
   - 所有按钮在点击后直接向后端 API 发送指令进行阻断/修改，并同步刷新工作台数据。

---

## 三、前后端数据契约与接口设计 (API Contracts)

### 3.1 审计日志与安全事件查询
- **端点**: `GET /api/v1/admin/audit-logs`
- **请求参数**:
  ```typescript
  interface AuditLogQuery {
    page: number;
    size: number;
    level?: 'HIGH' | 'MEDIUM' | 'LOW';
    status?: 'PENDING' | 'RESOLVED' | 'IGNORED';
  }
  ```
- **响应体 (Zod 校验契约)**:
  ```typescript
  import { z } from 'zod';

  export const SecurityAlertSchema = z.object({
    id: z.string(),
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
  ```

### 3.2 快捷阻断与一键处置接口
基于管理员的选择，我们将通过新增或调用后端安全管控 API 直接执行策略拦截：

1. **封禁账号/挂起用户**:
   - **端点**: `POST /api/v1/admin/users/{id}/suspend`
   - **状态码**: `200 OK` (成功挂起账号)

2. **角色回滚 (撤销提权)**:
   - **端点**: `POST /api/v1/admin/users/{id}/role/rollback`
   - **状态码**: `200 OK` (回滚为原角色权限)

3. **IP 黑名单拉黑**:
   - **端点**: `POST /api/v1/admin/security/ip-blacklist`
   - **参数**: `{ ipAddress: string }`
   - **状态码**: `201 Created`

4. **安全例外忽略**:
   - **端点**: `POST /api/v1/admin/audit-logs/{id}/ignore`
   - **状态码**: `200 OK`

---

## 四、实施计划

1. **第一阶段 (前端页面与交互开发)**:
   - 重构 [AdminWorkbench.tsx](file:///Users/liuyibin/project/promanage/promanage-frontend-react/src/pages/dashboard/workbenches/AdminWorkbench.tsx)。
   - 新增右侧抽屉组件，实现从右侧滑入/滑出的动画效果及状态维护。
   - 使用 Zod 定义并验证本地的 Mock 告警列表数据，确保类型健壮性。
2. **第二阶段 (后端 API 规范与端点开发)**:
   - 在后端 `AdminController` 中规范化 `GET /api/v1/admin/audit-logs` 返回，适配 C1 (全字符串枚举) 和 C2 (camelCase 命名风格)。
   - 提供上述封禁、回滚、IP 拉黑等 4 个控制端点，并加入 `@Idempotent` 幂等切面保障安全操作不被重复触发。
3. **第三阶段 (前后端集成与真接口替换)**:
   - 在前端移除 Mock 数据，使用 TanStack Query 钩子（如 `useQuery` 和 `useMutation`）替换拉取告警与执行处置动作。
   - 开启过渡期 fail-loud 护栏机制，拦截由于契约漂移导致的异常。
