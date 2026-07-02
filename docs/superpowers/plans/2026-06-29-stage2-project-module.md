# 阶段 2:项目模块 — 操作级权限(Track B,前端单边)+ 契约消债(Track A,待后端)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 对项目模块(`/projects`)落地操作级权限(Track B,前端单边可做);契约消债(Track A)记录为后端 blocker,本阶段不执行(待 C1)。

**Architecture:** 实测铁证 —— 与任务模块不同,**项目模块后端出参仍是 Integer**(`ProjectResponse.java:42,75` `private Integer status/priority`;`ProjectServiceImpl:565` `project.setStatus(dto.getStatus().getCode())` 把枚举转回 int 存 DB,Response 直接透传 int)。故 `project-adapter.ts` 的 `mapStatusToDomain(number)` **不是幽灵债,当前必需**。Track A(删 adapter)必须等后端把 `ProjectResponse` 字段改枚举(C1),本阶段只做 Track B。

**Tech Stack:** React 19 + TypeScript(strict)+ Zod + Zustand + TanStack Query 5

**关联文档:** `docs/superpowers/specs/2026-06-29-contract-first-governance-design.md`(治理设计)、`docs/HONEST-BASELINE-2026-06-29.md`(诚实基线)

**质量红线(每任务必须过):** `npx tsc --noEmit` 0 / `npx eslint . --ext ts,tsx --max-warnings 0` 0 / `npx vitest run` 全绿。禁 `any`/`as`/`!`。

**铁证依据:**
- 后端 `ProjectResponse.java:42` `private Integer status` / `:75` `private Integer priority`(出参 int,与 Task 不同)
- 后端 `ProjectServiceImpl:565` `project.setStatus(dto.getStatus().getCode())`(枚举→int 存 DB)
- 前端 `project-adapter.ts:16` `mapStatusToDomain(status: number | string)`(当前必需,非幽灵债)
- 前端项目写操作 UI:`project/index.tsx`(新建)、`detail.tsx`(归档/删除)、成员管理(Add/EditMemberRole/MemberList)

---

## Track A — 契约消债(本阶段不执行,记录后端 blocker)

**阻塞原因:** 后端 `ProjectResponse` 出参是 Integer,前端 adapter 必需。需后端先做 C1(`ProjectResponse.status/priority: Integer → 枚举类型`,让 `@JsonValue` 生效),与任务模块的 `convertToTaskResponse` 模式对齐。

**后端需做(记入 backend-alignment,本阶段不执行):**
1. `ProjectResponse.java:42` `private Integer status` → `private ProjectStatus status`
2. `ProjectResponse.java:75` `private Integer priority` → `private Priority priority`
3. `ProjectServiceImpl` 主路径(非降级)填 Response 时用 `ProjectStatus.getByCode(int)` 转枚举(对齐 `TaskQueryController.convertToTaskResponse:352` 模式)
4. 完成后前端才能:删 `project-adapter.ts` 的 `mapStatusToDomain`/`mapPriorityToDomain`;schema `union([number,string])` → `enum`

**Track A 解除条件(DoD,待后端):** 后端 `ProjectResponse` 出参纯 string 后,前端删 adapter + schema 收窄(同阶段 1 模式)。

---

## Track B — 操作级权限(本阶段执行,前端单边)

权限串(与路由 `project:view` 区分写操作):
- `project:create` — 新建项目
- `project:update` — 编辑项目、归档/恢复、成员角色变更
- `project:delete` — 删除项目、移除成员

### Task 1: project/index.tsx — 新建项目按钮套 `<Can>`

**Files:** `src/pages/project/index.tsx`

- [ ] **Step 1:** 读文件,定位"新建项目"按钮(`:185 handleCreateProject`、`:217 handleCreateProject`)。可能有两处(列表视图 + 空状态)。
- [ ] **Step 2:** `import { Can } from '@/components/common/Can'`,把新建按钮包 `<Can permission="project:create">`:
```tsx
<Can permission="project:create">
  <button onClick={handleCreateProject} className="...">新建项目</button>
</Can>
```
- [ ] **Step 3:** tsc + lint + vitest → 0
- [ ] **Step 4:** 提交 `feat(permission): gate project create button with <Can>`

### Task 2: project/detail.tsx — 归档/删除项目套 `<Can>`

**Files:** `src/pages/project/detail.tsx`

- [ ] **Step 1:** 定位 `handleArchive`(`:183`)、`handleDelete`(`:203`)绑定的按钮(可能是设置 tab 内的危险操作区)。
- [ ] **Step 2:** 归档按钮包 `<Can permission="project:update">`;删除按钮包 `<Can permission="project:delete">`。
- [ ] **Step 3:** tsc + lint + vitest → 0
- [ ] **Step 4:** 提交 `feat(permission): gate project archive/delete with <Can>`

### Task 3: 成员管理写操作套 `<Can>`

**Files:** `src/pages/project/components/AddMemberModal.tsx`、`EditMemberRoleModal.tsx`、`ProjectMemberList.tsx`

- [ ] **Step 1:** 读三个文件,定位写操作 UI(添加成员按钮/表单提交、角色变更 select、移除成员按钮)。
- [ ] **Step 2:**
  - AddMemberModal 的触发按钮 + 提交:`<Can permission="project:update">`(成员管理归 update)
  - EditMemberRoleModal 的角色变更:`<Can permission="project:update">`
  - ProjectMemberList 的移除成员按钮:`<Can permission="project:delete">`(移除=破坏性)
- [ ] **Step 3:** tsc + lint + vitest → 0
- [ ] **Step 4:** 提交 `feat(permission): gate project member management with <Can>`

### Task 4: 全量验证 + 更新基线(含 Track A blocker 记录)

**Files:** `docs/HONEST-BASELINE-2026-06-29.md`

- [ ] **Step 1:** 三门全绿 + 逻辑核查(`<Can>` 包的是写操作触发 UI)
- [ ] **Step 2:** 追加阶段 2 记录:
```markdown
## 十一、阶段 2 完成记录(项目模块)

**Track A(契约消债)— 🔴 后端 blocker,本阶段未执行:**
后端 ProjectResponse 出参仍是 Integer(实测 :42/:75),与任务模块不同。
需后端把 status/priority 改枚举类型(C1),前端才能删 project-adapter。
详见 backend-alignment。

**Track B(操作级权限)— ✅ 完成:**
- [x] project/index.tsx 新建按钮套 <Can>(project:create)
- [x] project/detail.tsx 归档/删除套 <Can>(project:update/delete)
- [x] 成员管理(添加/角色变更/移除)套 <Can>

**质量门禁:** tsc 0 / eslint 0 / vitest 全绿
**下一步:** 阶段 3(变更模块)Track B;或推动后端做 C1 解锁项目/变更/文档的 Track A。
```
- [ ] **Step 3:** 提交 `docs(baseline): record stage-2 (project permissions + Track A backend blocker)`

---

## 自检

**1. Spec 覆盖:** 第四节阶段2 Track B = Task 1/2/3;Track A 因后端 blocker 显式标注不执行(符合 C4 渐进 + fail-loud 原则)。**2. 占位符:** 无。**3. 类型一致:** `<Can permission="project:create/update/delete">` 跨任务一致。**4. 关键区分:** 项目模块 Track A 真实需后端(出参 int,非幽灵债),与阶段1 任务模块(出参 string,幽灵债)本质不同 —— 本计划如实反映,不照搬阶段1。
