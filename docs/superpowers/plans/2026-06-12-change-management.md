# 变更管理模块 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 按 `docs/module-specs/change-management.md` 规格实现变更管理模块（列表/详情/创建/审批/实施/完成），含 int↔string adapter、Zod schema、TanStack Query hooks 和两个页面。

**Architecture:** HANDOFF.md §5.6 正确流程：Zod schema → adapter → hooks → pages。影响分析(结构化 impact_target_id)因前后端模型不对齐，首期进 feature flag，UI 仅展示自由文本 `impact_analysis`。状态机以 `change-management.md §3` 建议的统一版本实现。

**Tech Stack:** React 19, TypeScript strict, TanStack Query 5, Zod, react-router-dom 6, Radix UI, Tailwind, sonner toast, lucide-react

**Spec reference:** `docs/module-specs/change-management.md`

**Pattern reference:** `src/lib/project-adapter.ts`, `src/schemas/project.ts`, `src/hooks/useProject.ts`

---

## File Map

| 文件 | 动作 | 职责 |
|---|---|---|
| `src/schemas/change.ts` | **新建** | Zod DTO schemas (wire format) |
| `src/lib/change-adapter.ts` | **新建** | int↔string adapter (status/priority/type/approvalStatus) |
| `src/lib/__tests__/change-adapter.test.ts` | **新建** | adapter 单测 |
| `src/hooks/useChange.ts` | **新建** | TanStack Query hooks |
| `src/pages/change/index.tsx` | **新建** | 变更列表页 `/changes` |
| `src/pages/change/detail.tsx` | **新建** | 变更详情页 `/changes/:id` |
| `src/pages/change/components/ChangeFormModal.tsx` | **新建** | 创建变更的 Modal 表单 |
| `src/pages/change/components/ChangeStatusBadge.tsx` | **新建** | 状态 Badge (纯展示) |
| `src/pages/change/components/ApprovalPanel.tsx` | **新建** | 审批列表 + 审批操作 |
| `src/pages/change/components/ImpactPanel.tsx` | **新建** | 影响分析展示 (首期: 自由文本; flag: 结构化) |
| `src/types/change.ts` | **修改** | 补 reason/reviewer/effort/rejection; 统一 ChangeStatus |
| `src/api/modules/change.ts` | **修改** | 补 `cancel()` action |
| `src/routes/index.tsx` | **修改** | 注册 `/changes` 和 `/changes/:id` |
| `src/config/menuConfig.ts` | **修改** | 侧边栏加变更管理入口 |

---

## Task 1: 更新 types/change.ts

- [ ] 将 ChangeStatus/ChangeType/ChangePriority 从 enum 改为字符串字面量联合
- [ ] 统一状态机：`DRAFT→SUBMITTED→UNDER_REVIEW→APPROVED→IMPLEMENTING→IMPLEMENTED/REJECTED→CLOSED`，加 CANCELLED
- [ ] 补缺口字段：reason, reviewerId, reviewerName, approvedBy, rejectionReason, rejectedAt, estimatedEffortHours, actualEffortHours
- [ ] ChangeImpact 改为：`{ impactAnalysis: string; rollbackPlan?: string; testStrategy?: string }`（首期 BE: impact_analysis text）
- [ ] ChangeStatistics 补全所有状态计数字段
- [ ] Run: `npx tsc --noEmit` → 0 errors

## Task 2: 新建 src/schemas/change.ts

- [ ] Zod DTO schema，接受 int 或 string（BE 返回 int，adapter 转换后）
- [ ] 兼容 snake_case/camelCase 双格式（BE 字段名可能两种）
- [ ] Run: `npx tsc --noEmit` → 0 errors

## Task 3: 新建 src/lib/change-adapter.ts + 单测

- [ ] STATUS_INT_TO_STRING / PRIORITY_INT_TO_STRING / APPROVAL_INT_TO_STRING 映射表
- [ ] mapChangeStatusToDomain/ToWire, mapChangePriorityToDomain/ToWire, mapApprovalStatusToDomain
- [ ] adaptChangeRequest, adaptChangeApproval, adaptChangeStatistics
- [ ] 统计适配器需处理 BE 别名：pending→submitted, reviewing→underReview, completed→implemented
- [ ] 单测覆盖：int映射、string透传、BE别名fallback、adaptChangeRequest snake_case字段
- [ ] Run: `npx vitest run src/lib/__tests__/change-adapter.test.ts` → all PASS
- [ ] Commit: `feat(change): add Zod schema, adapter, and types`

## Task 4: 新建 src/hooks/useChange.ts + 修改 change.ts API

- [ ] changeKeys 查询键工厂
- [ ] useChangeList(params) — Zod parse + adapt
- [ ] useChangeDetail(id)
- [ ] useChangeStatistics()
- [ ] useCreateChange / useApproveChange / useImplementChange / useCompleteChange / useCancelChange
- [ ] 所有 mutation onSuccess 做 invalidateQueries + toast.success
- [ ] 在 change.ts API 补 cancel() action
- [ ] Run: `npx tsc --noEmit` → 0 errors
- [ ] Commit: `feat(change): add TanStack Query hooks and cancel action`

## Task 5: 共享子组件

- [ ] **ChangeStatusBadge.tsx** — 纯展示，STATUS_LABEL + STATUS_COLOR 映射表，aria-label
- [ ] **ImpactPanel.tsx** — 展示 impactAnalysis 文本 + rollbackPlan + testStrategy；VITE_FEATURE_STRUCTURED_IMPACT flag 占位
- [ ] **ApprovalPanel.tsx** — 审批历史列表 + 审批操作区（APPROVED/REJECTED 按钮 + comment 输入），canApprove + isApprovable 双重判断
- [ ] Run: `npx tsc --noEmit` → 0 errors
- [ ] Commit: `feat(change): add shared components`

## Task 6: ChangeFormModal.tsx

- [ ] Radix Dialog，受控 open/onOpenChange
- [ ] 字段：title*, type(select), priority(select), description*, reason, impactAnalysis
- [ ] 所有 input/select/button 有唯一 id（浏览器测试用）
- [ ] 提交调用 useCreateChange().mutate()，onSuccess 关闭 modal
- [ ] Run: `npx tsc --noEmit` → 0 errors
- [ ] Commit: `feat(change): add ChangeFormModal`

## Task 7: 变更列表页 src/pages/change/index.tsx

- [ ] 统计摘要行（总数/待审批/评估中/已批准）
- [ ] 过滤器：状态 select + 关键字 input
- [ ] 列表卡片：优先级色标 + 标题 + 项目名 + 发起人 + ChangeStatusBadge，点击跳转详情
- [ ] 空态：引导创建第一个变更
- [ ] loading spinner
- [ ] btn-new-change 触发 ChangeFormModal
- [ ] Run: `npx tsc --noEmit` → 0 errors
- [ ] Commit: `feat(change): add change list page`

## Task 8: 变更详情页 src/pages/change/detail.tsx

- [ ] 2栏布局：左(8/12) = 描述+影响分析+审批面板；右(4/12) = 元信息+操作按钮
- [ ] 操作按钮按状态条件渲染：APPROVED→实施; IMPLEMENTING→完成; DRAFT/SUBMITTED/UNDER_REVIEW→取消
- [ ] canApprove 由 useEffectiveRole 判断（PROJECT_ADMIN/ORG_ADMIN/SUPER_ADMIN）
- [ ] canOperate 由角色判断
- [ ] isLoading/isError 状态处理
- [ ] 所有按钮有唯一 id
- [ ] Run: `npx tsc --noEmit` → 0 errors
- [ ] Commit: `feat(change): add change detail page`

## Task 9: 注册路由 + 侧边栏菜单

- [ ] routes/index.tsx 加 `/changes` + `/changes/:id`，用 RequireAuth 包裹
- [ ] menuConfig.ts 加 changes 菜单项，icon: GitPullRequest，roles 含 PROJECT_MEMBER+
- [ ] Run: `npx tsc --noEmit` → 0 errors
- [ ] Run: `npx vitest run` → 全绿 (≥174 tests)
- [ ] Run: `npx eslint src/pages/change/ src/schemas/change.ts src/hooks/useChange.ts src/lib/change-adapter.ts` → 0 errors
- [ ] Commit: `feat(change): wire routes and sidebar menu`

---

## 验证计划

```bash
npx tsc --noEmit
npx vitest run
grep "showError" src/api/request.ts   # CLEAN
npx eslint src/pages/change/ src/schemas/change.ts src/hooks/useChange.ts src/lib/change-adapter.ts
```

手动验证：
1. 侧边栏出现"变更管理"，点击进入 /changes
2. 新建变更 → 列表刷新
3. 点击条目 → 详情页，影响分析/审批记录显示
4. 有权限角色：批准/驳回 → 状态变更
5. APPROVED → 实施 → IMPLEMENTING → 完成 → IMPLEMENTED

---

## 后端硬伤说明（不卡进度）

| 缺口 | 处理 |
|---|---|
| impact_target_id 结构化影响（FE≠BE 模型） | ImpactPanel feature flag 占位，待对齐后启用 |
| scheduledAt 无 BE 列 | 创建表单中不显示此字段 |
| requester/approver 名称 join | 首期 fallback 显示 id，BE 补 join 后自动生效 |
| status/priority int 取值集 | Adapter 映射表已覆盖，未知值 fallback 安全降级 |
