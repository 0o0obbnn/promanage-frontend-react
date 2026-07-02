# 阶段 0:权限基础设施 + AI god-store 隔离 实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 在不依赖后端的前提下,搭建权限纵深防御的基础设施层(统一 UserRole、激活路由守卫、操作级 `<Can>` 组件、feature flag 系统),并隔离违反 D2 的 AI god-store,为后续阶段 1-6 的模块级推进打好地基。

**Architecture:** 复用已有地基——`RequirePermissions` 守卫(已实现,含 loading/failed 态 + AND/OR + SUPER_ADMIN 旁路)、`useHasPermission` hook、`role-adapter` 的 SUPER_ADMIN 优先均已存在但未接线。本阶段做的是:统一 `UserRole` 为单一 Zod 来源、把守卫接到路由、提供声明式 `<Can>` 组件、引入正式 feature flag 系统、把 AI god-store 隔离在 flag 后。所有改动均为前端单边,无需等后端。

**Tech Stack:** React 19 + TypeScript(strict)+ Zod + Zustand + react-router-dom 6 + TanStack Query 5

**关联文档:** `docs/superpowers/specs/2026-06-29-contract-first-governance-design.md`(治理设计)、`docs/HONEST-BASELINE-2026-06-29.md`(诚实基线)

**质量红线(每任务必须过):** `npx tsc --noEmit` 0 错误;`npx eslint . --ext ts,tsx --max-warnings 0` 0 错误;`npx vitest run` 全绿。所有代码禁 `any`/`as`/`!`(I/O 边界用带理由的 `eslint-disable-next-line`)。

**实测依据(本计划基于的代码现状,非假设):**
- `RequirePermissions` 存在于 `src/routes/composable-guards.tsx:29`,已实现响应式 store 订阅 + loading/failed UI + AND/OR + Navigate to `/403`,**仅未接到业务路由**(非死代码,是接线问题)
- `useHasPermission` 存在于 `src/hooks/useHasPermission.ts`(单权限 reactive 检查)
- `role-adapter.ts` 的 `getPrimaryRole` 已含 SUPER_ADMIN 优先(`if (roles.includes('SUPER_ADMIN')) return 'SUPER_ADMIN'`)
- `/403` 路由已存在(`routes/index.tsx:109`)
- `useAgentStore.ts` 723 行,被 5 个 workbench(PM/Dev/QA/Exec/ProductManager)+ AIDraftOverlay 组件引用
- `UserRole` 双重定义:`types/global.ts` 的 TS `enum` vs `schemas/auth.ts` 的 Zod `z.enum`
- 18 个空壳菜单已用临时 `enabled: false` 隐藏(止血阶段)

---

## 文件结构(本阶段涉及的文件)

**新建:**
- `src/lib/permissions.ts` — 权限判定核心(集中 SUPER_ADMIN 旁路 + 显式 AND/OR)
- `src/components/common/Can.tsx` — 声明式操作级权限组件(`<Can permission="...">`)
- `src/config/features.ts` — feature flag 注册表(强类型 key + 环境变量驱动 + fail-safe 默认关)
- `src/hooks/useFeatureFlag.ts` — feature flag 消费 hook

**修改:**
- `src/schemas/auth.ts` — `UserRole` 标注为唯一来源
- `src/types/global.ts` — 删除 `enum UserRole`,改为 re-export(保持向后兼容的单一来源)
- `src/routes/index.tsx` — 给业务路由套 `RequirePermissions`
- `src/config/menuConfig.ts` — 临时 `enabled` 收敛为 `featureFlag` 字段
- `src/types/chassis.ts` — `NavItem` 用 `featureFlag: FeatureKey` 取代 `enabled?: boolean`
- `src/hooks/useMenuItems.ts` — 菜单过滤走统一权限判定 + feature flag
- `src/pages/dashboard/workbenches/{PM,Dev,QA,Exec,ProductManager}Workbench.tsx` — AI god-store 引用隔离在 flag 后

**测试:**
- `src/lib/__tests__/permissions.test.ts`
- `src/components/common/__tests__/Can.test.tsx`
- `src/config/__tests__/features.test.ts`
- `src/hooks/__tests__/useFeatureFlag.test.ts`

---

## Task 1: 权限判定核心 `lib/permissions.ts`

集中权限判定逻辑:SUPER_ADMIN 旁路、显式 AND/OR。这是纵深防御三层的**共享判定点**,消除当前守卫(OR)与菜单(AND)的语义分裂。

**Files:**
- Create: `src/lib/permissions.ts`
- Test: `src/lib/__tests__/permissions.test.ts`

- [ ] **Step 1: 写失败测试**

```ts
// src/lib/__tests__/permissions.test.ts
import { describe, it, expect } from 'vitest'
import { isSuperAdmin, hasAnyPermission, hasAllPermissions, can } from '../permissions'

describe('permissions', () => {
  describe('isSuperAdmin', () => {
    it('returns true when SUPER_ADMIN in roleCodes', () => {
      expect(isSuperAdmin(['SUPER_ADMIN', 'DEVELOPER'])).toBe(true)
    })
    it('returns false when SUPER_ADMIN not in roleCodes', () => {
      expect(isSuperAdmin(['DEVELOPER'])).toBe(false)
    })
    it('returns false for empty', () => {
      expect(isSuperAdmin([])).toBe(false)
    })
  })

  describe('hasAnyPermission (OR)', () => {
    it('returns true if user has any of required', () => {
      expect(hasAnyPermission(['task:read'], ['task:read', 'bug:read'])).toBe(true)
    })
    it('returns false if user has none', () => {
      expect(hasAnyPermission([], ['task:read'])).toBe(false)
    })
  })

  describe('hasAllPermissions (AND)', () => {
    it('returns true only if user has all required', () => {
      expect(hasAllPermissions(['task:read', 'bug:read'], ['task:read', 'bug:read'])).toBe(true)
      expect(hasAllPermissions(['task:read'], ['task:read', 'bug:read'])).toBe(false)
    })
  })

  describe('can (unified, with SUPER_ADMIN bypass)', () => {
    it('SUPER_ADMIN bypasses any permission check', () => {
      expect(can([], ['task:read'], true, ['SUPER_ADMIN'])).toBe(true)
    })
    it('empty required = allowed (no permission needed)', () => {
      expect(can([], [], true, ['DEVELOPER'])).toBe(true)
    })
    it('non-admin respects OR logic', () => {
      expect(can(['task:read'], ['task:read'], true, ['DEVELOPER'])).toBe(true)
      expect(can([], ['task:read'], true, ['DEVELOPER'])).toBe(false)
    })
    it('non-admin respects AND logic', () => {
      expect(can(['task:read', 'bug:read'], ['task:read', 'bug:read'], false, ['DEVELOPER'])).toBe(true)
      expect(can(['task:read'], ['task:read', 'bug:read'], false, ['DEVELOPER'])).toBe(false)
    })
  })
})
```

- [ ] **Step 2: 运行测试确认失败**

Run: `npx vitest run src/lib/__tests__/permissions.test.ts`
Expected: FAIL — `Cannot find module '../permissions'`

- [ ] **Step 3: 实现 `permissions.ts`**

```ts
// src/lib/permissions.ts
import { useAuthStore } from '@/stores/useAuthStore'
import type { UserInfo } from '@/schemas/auth'

/**
 * 权限判定核心 —— 纵深防御三层(路由/菜单/操作)的共享判定点。
 * 集中 SUPER_ADMIN 旁路 + 显式 AND/OR 语义,消除各处散落的判断。
 *
 * 权限串为弱类型 string(后端角色权威规范化后,会升级为强类型 Permission 联合);
 * 当前以后端返回的 permission 字符串为准,前端不发明新串。
 */

/** 用户是否为 SUPER_ADMIN(旁路所有权限检查)。 */
export function isSuperAdmin(roleCodes: string[]): boolean {
  return roleCodes.includes('SUPER_ADMIN')
}

/** OR 逻辑:用户拥有任一所需权限即通过(不含旁路)。 */
export function hasAnyPermission(userPerms: string[], required: string[]): boolean {
  return required.some((p) => userPerms.includes(p))
}

/** AND 逻辑:用户须拥有全部所需权限(不含旁路)。 */
export function hasAllPermissions(userPerms: string[], required: string[]): boolean {
  return required.every((p) => userPerms.includes(p))
}

/**
 * 统一判定(含 SUPER_ADMIN 旁路)。
 * @param userPerms 用户权限串
 * @param required  所需权限串
 * @param any       true=OR(任一),false=AND(全部)
 * @param roleCodes 用户角色码(用于 SUPER_ADMIN 旁路)
 */
export function can(
  userPerms: string[],
  required: string[],
  any: boolean,
  roleCodes: string[]
): boolean {
  if (isSuperAdmin(roleCodes)) return true
  if (required.length === 0) return true
  return any ? hasAnyPermission(userPerms, required) : hasAllPermissions(userPerms, required)
}
```

- [ ] **Step 4: 运行测试确认通过**

Run: `npx vitest run src/lib/__tests__/permissions.test.ts`
Expected: PASS — 全部用例通过

- [ ] **Step 5: 类型 + lint 检查**

Run: `npx tsc --noEmit && npx eslint src/lib/permissions.ts --max-warnings 0`
Expected: 0 错误

- [ ] **Step 6: 提交**

```bash
git add src/lib/permissions.ts src/lib/__tests__/permissions.test.ts
git commit -m "feat(permission): add unified permission check core with SUPER_ADMIN bypass"
```

---

## Task 2: 声明式操作级权限组件 `<Can>`

提供 React 声明式 API,用于按钮级权限控制。组件内部走 Task 1 的 `can`,与守卫/菜单共享同一判定点。

**Files:**
- Create: `src/components/common/Can.tsx`
- Test: `src/components/common/__tests__/Can.test.tsx`

- [ ] **Step 1: 写失败测试**

```tsx
// src/components/common/__tests__/Can.test.tsx
import { describe, it, expect, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import { Can } from '../Can'
import { useAuthStore } from '@/stores/useAuthStore'

describe('<Can> component', () => {
  beforeEach(() => {
    useAuthStore.setState({
      permissions: [],
      userInfo: {
        id: 1, username: 'dev', email: 'dev@x.com', status: 1,
        createTime: '', updateTime: '',
        roles: [{ id: 2, roleName: 'Dev', roleCode: 'DEVELOPER' }]
      }
    })
  })

  it('renders children when user has permission', () => {
    useAuthStore.setState({ permissions: ['bug:delete'] })
    render(<Can permission="bug:delete"><button>删除</button></Can>)
    expect(screen.getByText('删除')).toBeInTheDocument()
  })

  it('renders nothing when user lacks permission', () => {
    useAuthStore.setState({ permissions: [] })
    render(<Can permission="bug:delete"><button>删除</button></Can>)
    expect(screen.queryByText('删除')).not.toBeInTheDocument()
  })

  it('renders fallback when provided and permission denied', () => {
    useAuthStore.setState({ permissions: [] })
    render(<Can permission="bug:delete" fallback={<span>无权</span>}><button>删除</button></Can>)
    expect(screen.getByText('无权')).toBeInTheDocument()
    expect(screen.queryByText('删除')).not.toBeInTheDocument()
  })

  it('SUPER_ADMIN bypasses check', () => {
    useAuthStore.setState({
      permissions: [],
      userInfo: {
        id: 1, username: 'admin', email: 'a@x.com', status: 1,
        createTime: '', updateTime: '',
        roles: [{ id: 1, roleName: 'Admin', roleCode: 'SUPER_ADMIN' }]
      }
    })
    render(<Can permission="anything"><button>管理</button></Can>)
    expect(screen.getByText('管理')).toBeInTheDocument()
  })

  it('anyOf uses OR logic', () => {
    useAuthStore.setState({ permissions: ['doc:preview'] })
    render(<Can anyOf={['doc:read', 'doc:preview']}><button>预览</button></Can>)
    expect(screen.getByText('预览')).toBeInTheDocument()
  })

  it('allOf uses AND logic', () => {
    useAuthStore.setState({ permissions: ['doc:read'] })
    render(<Can allOf={['doc:read', 'doc:write']}><button>编辑</button></Can>)
    expect(screen.queryByText('编辑')).not.toBeInTheDocument()
  })
})
```

- [ ] **Step 2: 运行测试确认失败**

Run: `npx vitest run src/components/common/__tests__/Can.test.tsx`
Expected: FAIL — `Cannot find module '../Can'`

- [ ] **Step 3: 实现 `<Can>`**

```tsx
// src/components/common/Can.tsx
import React from 'react'
import { useAuthStore } from '@/stores/useAuthStore'
import { can } from '@/lib/permissions'

interface CanProps {
  /** 所需权限串(单个;多权限用 anyOf/allOf)。 */
  permission?: string
  /** OR 逻辑:拥有任一即通过。 */
  anyOf?: string[]
  /** AND 逻辑:须拥有全部。 */
  allOf?: string[]
  /** 权限不满足时的回退内容(默认渲染 null)。 */
  fallback?: React.ReactNode
  children: React.ReactNode
}

/**
 * 声明式操作级权限组件。
 * 走 lib/permissions 的 can(含 SUPER_ADMIN 旁路),与守卫/菜单共享判定点。
 *
 * 用法:
 *   <Can permission="bug:delete"><Button>删除</Button></Can>
 *   <Can anyOf={['doc:read','doc:preview']}>...</Can>
 */
export const Can: React.FC<CanProps> = ({ permission, anyOf, allOf, fallback = null, children }) => {
  const userPerms = useAuthStore((s) => s.permissions)
  const userInfo = useAuthStore((s) => s.userInfo)
  const roleCodes = (userInfo?.roles ?? []).map((r) => r.roleCode)

  // 推导 required + any 语义
  let required: string[]
  let any: boolean
  if (permission) {
    required = [permission]
    any = true
  } else if (anyOf) {
    required = anyOf
    any = true
  } else if (allOf) {
    required = allOf
    any = false
  } else {
    // 未指定权限要求 = 不做权限控制(渲染 children)
    return <>{children}</>
  }

  const allowed = can(userPerms, required, any, roleCodes)
  return <>{allowed ? children : fallback}</>
}
```

- [ ] **Step 4: 运行测试确认通过**

Run: `npx vitest run src/components/common/__tests__/Can.test.tsx`
Expected: PASS — 全部用例通过

- [ ] **Step 5: 类型 + lint 检查**

Run: `npx tsc --noEmit && npx eslint src/components/common/Can.tsx --max-warnings 0`
Expected: 0 错误

- [ ] **Step 6: 提交**

```bash
git add src/components/common/Can.tsx src/components/common/__tests__/Can.test.tsx
git commit -m "feat(permission): add declarative <Can> component for action-level gating"
```

---

## Task 3: Feature flag 系统

引入正式 feature flag 注册表 + hook,替代止血阶段的临时 `enabled` 字段。flag = 特性是否存在(与 permission 能否使用解耦)。fail-safe 默认关。

**Files:**
- Create: `src/config/features.ts`
- Create: `src/hooks/useFeatureFlag.ts`
- Test: `src/config/__tests__/features.test.ts`
- Test: `src/hooks/__tests__/useFeatureFlag.test.ts`

- [ ] **Step 1: 写失败测试(features.ts)**

```ts
// src/config/__tests__/features.test.ts
import { describe, it, expect, vi } from 'vitest'
import { isFeatureEnabled, FEATURE_KEYS } from '../features'

describe('features', () => {
  it('FEATURE_KEYS contains known flags', () => {
    expect(FEATURE_KEYS).toContain('AI_DRAFT')
    expect(FEATURE_KEYS).toContain('ROADMAP')
  })

  it('returns false when env var unset (fail-safe default off)', () => {
    vi.stubEnv('VITE_FEATURE_AI_DRAFT', '')
    expect(isFeatureEnabled('AI_DRAFT')).toBe(false)
  })

  it('returns true when env var is "true"', () => {
    vi.stubEnv('VITE_FEATURE_AI_DRAFT', 'true')
    expect(isFeatureEnabled('AI_DRAFT')).toBe(true)
    vi.unstubAllEnvs()
  })

  it('returns false when env var is "false"', () => {
    vi.stubEnv('VITE_FEATURE_AI_DRAFT', 'false')
    expect(isFeatureEnabled('AI_DRAFT')).toBe(false)
    vi.unstubAllEnvs()
  })
})
```

- [ ] **Step 2: 运行测试确认失败**

Run: `npx vitest run src/config/__tests__/features.test.ts`
Expected: FAIL — `Cannot find module '../features'`

- [ ] **Step 3: 实现 `features.ts`**

```ts
// src/config/features.ts
/**
 * Feature flag 注册表。
 *
 * 设计原则(见治理设计 §5.2):
 * - flag = 特性是否存在于代码/导航中,与 permission(能否使用)正交解耦。
 * - fail-safe default:未显式开启的 flag 默认 false(路线图能力不出现在生产)。
 * - 强类型 key:防止散落字符串;新增 flag 必须在此注册。
 *
 * 环境变量约定:`VITE_FEATURE_<KEY>` = 'true' | 'false'(缺省 = false)。
 * 切换 flag 需重新构建(编译时门槛,非运行时灰度)。
 */

export const FEATURE_KEYS = [
  'AI_DRAFT',          // AI god-store / AIDraftOverlay(D2:默认关,待 Track A 启发式就绪)
  'ROADMAP',           // 未实现页面
  'FEEDBACK',          // 未实现页面
  'COMPETITORS',       // 未实现页面
  'EXEC_RISK',         // 高层-风险审批:未实现
  'EXEC_BRIEFING',     // 高层-投资人简报:未实现
  'EXEC_AUDIT',        // 高层-审计队列:未实现
  'DEV_PRS',           // 开发-PR评审:未实现
  'DEV_AGENT',         // 开发-Agent控制台:未实现
  'QA_LAB',            // QA-测试矩阵:未实现
  'QA_RELEASE',        // QA-发行门径:未实现
  'QA_AITEST',         // QA-AI测试:未实现
  'VENDOR_CONTRACT',   // 供应商-合同:未实现
  'VENDOR_DELIVERABLES',// 供应商-交付物:未实现
  'AUDITOR_TIMELINE',  // 审计-时间线:未实现
  'CUSTOMER_PROJECT',  // 客户-项目协同:未实现
  'ADMIN_USERS',       // 管理台-用户管理:未实现
  'ADMIN_ROLES',       // 管理台-角色管理:未实现
  'ADMIN_SYSTEM',      // 管理台-系统设置:未实现
] as const

export type FeatureKey = (typeof FEATURE_KEYS)[number]

const env = import.meta.env as Record<string, string | undefined>

/**
 * 某个 feature flag 是否开启。默认 false(fail-safe)。
 */
export function isFeatureEnabled(key: FeatureKey): boolean {
  return env[`VITE_FEATURE_${key}`] === 'true'
}
```

- [ ] **Step 4: 写 useFeatureFlag 测试**

```ts
// src/hooks/__tests__/useFeatureFlag.test.ts
import { describe, it, expect } from 'vitest'
import { renderHook } from '@testing-library/react'
import { useFeatureFlag } from '../useFeatureFlag'

describe('useFeatureFlag', () => {
  it('returns boolean for given key', () => {
    const { result } = renderHook(() => useFeatureFlag('AI_DRAFT'))
    expect(typeof result.current).toBe('boolean')
  })
})
```

- [ ] **Step 5: 实现 `useFeatureFlag`**

```ts
// src/hooks/useFeatureFlag.ts
import { isFeatureEnabled, type FeatureKey } from '@/config/features'

/**
 * 消费 feature flag 的 hook。
 * 当前 flag 为编译时门槛(env 驱动),不涉及运行时订阅,故无需 useState/useEffect。
 * 后续若引入远程配置,可在此扩展为响应式。
 */
export function useFeatureFlag(key: FeatureKey): boolean {
  return isFeatureEnabled(key)
}
```

- [ ] **Step 6: 运行全部 flag 测试确认通过**

Run: `npx vitest run src/config/__tests__/features.test.ts src/hooks/__tests__/useFeatureFlag.test.ts`
Expected: PASS

- [ ] **Step 7: 类型 + lint 检查**

Run: `npx tsc --noEmit && npx eslint src/config/features.ts src/hooks/useFeatureFlag.ts --max-warnings 0`
Expected: 0 错误

- [ ] **Step 8: 提交**

```bash
git add src/config/features.ts src/hooks/useFeatureFlag.ts src/config/__tests__/features.test.ts src/hooks/__tests__/useFeatureFlag.test.ts
git commit -m "feat(feature-flag): add typed feature flag registry and hook (fail-safe default off)"
```

---

## Task 4: 统一 UserRole 为单一 Zod 来源

消除 `types/global.ts` 的 TS `enum UserRole` 与 `schemas/auth.ts` 的 Zod 双重定义。改为 schemas/auth 为唯一来源,global.ts re-export 保持向后兼容。

**Files:**
- Modify: `src/types/global.ts`(删除 enum,re-export)
- Modify: `src/schemas/auth.ts`(加注释明确为唯一来源)

- [ ] **Step 1: 修改 `schemas/auth.ts` 注释(明确唯一来源)**

确认 `UserRoleSchema` 定义区注释为(若已有则保留):

```ts
// src/schemas/auth.ts
/**
 * 前端 UserRole 的唯一来源(canonical source)。
 * 所有消费者应从本文件导入 UserRole;types/global.ts 仅 re-export 保持兼容。
 * 画像轴:仅用于"默认工作台视图",不参与权限 gating(gating 走 permission 串)。
 */
export const UserRoleSchema = z.enum([
  'SUPER_ADMIN',
  'PROJECT_MANAGER',
  'EXECUTIVE',
  'PRODUCT_MANAGER',
  'DEVELOPER',
  'QA',
  'EXTERNAL_VENDOR',
  'EXTERNAL_AUDITOR',
  'EXTERNAL_CUSTOMER',
])

export type UserRole = z.infer<typeof UserRoleSchema>
```

- [ ] **Step 2: 修改 `types/global.ts`,删除 enum,re-export**

把原 `export enum UserRole {...}`(含上方注释)整体替换为:

```ts
// src/types/global.ts —— 原 enum UserRole 位置
/**
 * UserRole 从 schemas/auth 唯一导入(canonical source)。
 * 此处 re-export 保持历史导入路径 `@/types/global` 向后兼容。
 * 画像轴:仅用于默认工作台视图,不参与 gating。
 */
export type { UserRole } from '@/schemas/auth'
```

- [ ] **Step 3: 运行类型检查,定位所有 `UserRole.XXX` 用法**

原 enum 的消费者(`dashboard/index.tsx`、`useThemeStore.ts`、`TopBar.tsx`)可能有 `UserRole.DEVELOPER` 这类**值引用**,改成 type re-export 后会失效。

Run: `npx tsc --noEmit 2>&1 | grep "UserRole"`

对每处报错,把 `UserRole.PROJECT_MANAGER` 改为字符串字面量 `'PROJECT_MANAGER'`(与 Zod enum 值一致)。例如 `dashboard/index.tsx` 的 switch case:

```tsx
// 改前: case UserRole.PROJECT_MANAGER:
// 改后:
case 'PROJECT_MANAGER':
  return <PMWorkbench />
```

- [ ] **Step 4: 运行类型检查直到 0 错误**

Run: `npx tsc --noEmit`
Expected: 0 错误

- [ ] **Step 5: 运行测试**

Run: `npx vitest run`
Expected: 全绿(关注 dashboard、chassis、scopeStore、role 测试 —— 它们引用 UserRole)

- [ ] **Step 6: lint 检查**

Run: `npx eslint . --ext ts,tsx --max-warnings 0`
Expected: 0 错误

- [ ] **Step 7: 提交**

```bash
git add -A
git commit -m "refactor(role): unify UserRole to single Zod source, drop duplicate enum"
```

---

## Task 5: 激活路由守卫 `RequirePermissions`

把已实现但未接线的 `RequirePermissions` 守卫接到业务路由。**复用现有守卫,不重写。**

**Files:**
- Modify: `src/routes/index.tsx`(业务路由套守卫)

- [ ] **Step 1: 修改路由,给业务路由套 `RequirePermissions`**

`src/routes/index.tsx` 的 DefaultLayout children,每个有明确权限域的路由用 `RequirePermissions` 包裹。先在文件顶部加 import:

```tsx
// src/routes/index.tsx —— 顶部 import 区
import { RequirePermissions } from './composable-guards'
```

然后把业务路由的 `element` 改为 `RequirePermissions` 包裹(dashboard / search / notifications 通用页保持无守卫,登录即可):

```tsx
// DefaultLayout children 改造(逐个业务路由):
{
  path: 'projects',
  element: (
    <RequirePermissions permissions={['project:view']}>
      <ProjectList />
    </RequirePermissions>
  ),
},
{
  path: 'projects/:id',
  element: (
    <RequirePermissions permissions={['project:view']}>
      <ProjectDetail />
    </RequirePermissions>
  ),
},
{
  path: 'tasks',
  element: (
    <RequirePermissions permissions={['task:view']}>
      <TaskWorkspace />
    </RequirePermissions>
  ),
},
{
  path: 'test',
  element: (
    <RequirePermissions permissions={['test:view']}>
      <TestCenter />
    </RequirePermissions>
  ),
},
{
  path: 'test/bugs',
  element: (
    <RequirePermissions permissions={['test:view']}>
      <BugList />
    </RequirePermissions>
  ),
},
{
  path: 'test/bugs/:id',
  element: (
    <RequirePermissions permissions={['test:view']}>
      <BugDetail />
    </RequirePermissions>
  ),
},
{
  path: 'documents',
  element: (
    <RequirePermissions permissions={['document:view']}>
      <DocumentCenter />
    </RequirePermissions>
  ),
},
{
  path: 'documents/:id',
  element: (
    <RequirePermissions permissions={['document:view']}>
      <DocumentDetail />
    </RequirePermissions>
  ),
},
{
  path: 'changes',
  element: (
    <RequirePermissions permissions={['change:view']}>
      <ProjectChangeList />
    </RequirePermissions>
  ),
},
{
  path: 'changes/:id',
  element: (
    <RequirePermissions permissions={['change:view']}>
      <ProjectChangeDetail />
    </RequirePermissions>
  ),
},
// dashboard / search / notifications 保持无 RequirePermissions(登录即可)
```

- [ ] **Step 2: 验证现有路由测试**

Run: `npx vitest run src/routes/__tests__/`
Expected: 若测试因守卫阻断(缺少 mock 权限),更新测试 mock 提供对应权限串(如 `useAuthStore.setState({ permissions: ['project:view', ...] })`);否则全绿。

- [ ] **Step 3: 类型 + lint 检查**

Run: `npx tsc --noEmit && npx eslint src/routes/index.tsx --max-warnings 0`
Expected: 0 错误

- [ ] **Step 4: 提交**

```bash
git add src/routes/
git commit -m "feat(permission): wire RequirePermissions guard to business routes"
```

---

## Task 6: 菜单过滤收敛为统一权限判定 + feature flag

`useMenuItems` 走 Task 1 的统一判定(消除 AND/OR 分裂);`menuConfig.ts` 的临时 `enabled` 收敛为 feature flag 驱动。

**Files:**
- Modify: `src/types/chassis.ts`(`NavItem` 用 `featureFlag` 取代 `enabled`)
- Modify: `src/config/menuConfig.ts`(18 个空壳项挂 `featureFlag`)
- Modify: `src/hooks/useMenuItems.ts`(走统一判定 + flag)

- [ ] **Step 1: 修改 `src/types/chassis.ts`,NavItem 加 `featureFlag`,删 `enabled`**

```ts
// src/types/chassis.ts —— NavItem 接口
import type { FeatureKey } from '@/config/features'

export interface NavItem {
  key: string
  label: string
  icon?: string
  route?: string
  children?: NavItem[]
  badge?: number | string
  disabled?: boolean
  permissions?: string[]
  /** feature flag:该菜单项仅在对应 flag 开启时显示。未实现页面挂此字段。 */
  featureFlag?: FeatureKey
  meta?: {
    roles?: UserRole[]
    auditTag?: string
  }
}
```

删除止血阶段加的 `enabled?: boolean` 字段(被 featureFlag 取代)。

- [ ] **Step 2: 修改 `src/config/menuConfig.ts`,18 个空壳项改挂 `featureFlag`**

```ts
// src/config/menuConfig.ts
import type { NavItem } from '@/types/chassis'

export const SYSTEM_MENU_CONFIG: NavItem[] = [
  // —— 已实现的核心页 ——
  { key: 'dashboard', label: '工作台', route: '/dashboard', icon: 'DashboardOutlined' },
  { key: 'projects', label: '我的项目', route: '/projects', icon: 'FolderOutlined', permissions: ['project:view'] },
  { key: 'tasks', label: '我的任务', route: '/tasks', icon: 'CheckSquareOutlined', permissions: ['task:view'] },
  { key: 'test', label: '测试管理', route: '/test', icon: 'BugOutlined', permissions: ['test:view'] },
  { key: 'documents', label: '文档中心', route: '/documents', icon: 'FileTextOutlined', permissions: ['document:view'] },
  { key: 'changes', label: '变更记录', route: '/changes', icon: 'SwapOutlined', permissions: ['change:view'] },

  // —— 未实现,挂在 feature flag 后(默认关)——
  { key: 'roadmap', label: 'Roadmap', route: '/roadmap', icon: 'ProjectOutlined', permissions: ['roadmap:read'], featureFlag: 'ROADMAP' },
  { key: 'feedback', label: 'Feedback', route: '/feedback', icon: 'MessageOutlined', permissions: ['feedback:read'], featureFlag: 'FEEDBACK' },
  { key: 'competitors', label: '竞品对位', route: '/competitors', icon: 'RadarChartOutlined', permissions: ['competitors:read'], featureFlag: 'COMPETITORS' },
  { key: 'exec.risk', label: '风险审批', route: '/dashboard/risk-approval', icon: 'AlertOutlined', permissions: ['risk:approve'], featureFlag: 'EXEC_RISK' },
  { key: 'exec.briefing', label: '投资人简报', route: '/dashboard/briefing', icon: 'BriefingOutlined', permissions: ['briefing:read'], featureFlag: 'EXEC_BRIEFING' },
  { key: 'exec.audit', label: '审计队列', route: '/dashboard/audit-queue', icon: 'AuditOutlined', permissions: ['audit:read'], featureFlag: 'EXEC_AUDIT' },
  { key: 'dev.prs', label: 'PR 评审', route: '/dashboard/pull-requests', icon: 'GitPullRequestOutlined', permissions: ['pr:review'], featureFlag: 'DEV_PRS' },
  { key: 'dev.agent', label: 'Agent 控制台', route: '/dashboard/agent', icon: 'RobotOutlined', permissions: ['agent:control'], featureFlag: 'DEV_AGENT' },
  { key: 'qa.lab', label: '测试矩阵', route: '/dashboard/test/lab', icon: 'ExperimentOutlined', permissions: ['test:lab'], featureFlag: 'QA_LAB' },
  { key: 'qa.release', label: '发行门径', route: '/dashboard/test/release', icon: 'RocketOutlined', permissions: ['test:release'], featureFlag: 'QA_RELEASE' },
  { key: 'qa.aitest', label: 'AI 测试', route: '/dashboard/test/ai', icon: 'RobotOutlined', permissions: ['test:ai'], featureFlag: 'QA_AITEST' },
  { key: 'vendor.contract', label: '我的合同', route: '/dashboard/vendor/contract', icon: 'FileTextOutlined', permissions: ['vendor:contract'], featureFlag: 'VENDOR_CONTRACT' },
  { key: 'vendor.deliverables', label: '交付物', route: '/dashboard/vendor/deliverables', icon: 'FolderOutlined', permissions: ['vendor:deliverables'], featureFlag: 'VENDOR_DELIVERABLES' },
  { key: 'auditor.timeline', label: '审计时间线', route: '/dashboard/auditor/timeline', icon: 'ClockCircleOutlined', permissions: ['auditor:timeline'], featureFlag: 'AUDITOR_TIMELINE' },
  { key: 'customer.project', label: '项目协同', route: '/dashboard/customer/project', icon: 'TeamOutlined', permissions: ['customer:project'], featureFlag: 'CUSTOMER_PROJECT' },
  { key: 'admin.users', label: '用户管理', route: '/admin/users', icon: 'TeamOutlined', permissions: ['user:write'], featureFlag: 'ADMIN_USERS' },
  { key: 'admin.roles', label: '角色管理', route: '/admin/roles', icon: 'SafetyCertificateOutlined', permissions: ['role:write'], featureFlag: 'ADMIN_ROLES' },
  { key: 'admin.system', label: '系统设置', route: '/settings', icon: 'SettingOutlined', permissions: ['system:write'], featureFlag: 'ADMIN_SYSTEM' },
]
```

- [ ] **Step 3: 修改 `src/hooks/useMenuItems.ts` —— flag + 统一权限判定**

```ts
// src/hooks/useMenuItems.ts
import { useMemo } from 'react'
import { useAuthStore } from '@/stores/useAuthStore'
import { SYSTEM_MENU_CONFIG } from '@/config/menuConfig'
import { isFeatureEnabled } from '@/config/features'
import { can } from '@/lib/permissions'
import type { NavItem } from '@/types/chassis'

export function useMenuItems() {
  const permissions = useAuthStore((state) => state.permissions)
  const userInfo = useAuthStore((state) => state.userInfo)

  const filteredMenuItems = useMemo<NavItem[]>(() => {
    const roleCodes = (userInfo?.roles ?? []).map((r) => r.roleCode)
    return SYSTEM_MENU_CONFIG.filter((item) => {
      // feature flag 关 = 隐藏(未实现页面)
      if (item.featureFlag && !isFeatureEnabled(item.featureFlag)) {
        return false
      }
      // 统一权限判定(OR 语义,含 SUPER_ADMIN 旁路)—— 与路由守卫共享 can
      if (!item.permissions || item.permissions.length === 0) {
        return true
      }
      return can(permissions, item.permissions, true, roleCodes)
    })
  }, [permissions, userInfo])

  return { filteredMenuItems }
}
```

- [ ] **Step 4: 运行测试**

Run: `npx vitest run src/hooks/__tests__/ src/layouts/__tests__/`
Expected: 全绿(chassis.test mock 了 useMenuItems,不受影响;若有 hooks 测试断言旧 `enabled` 逻辑,更新)

- [ ] **Step 5: 类型 + lint 检查**

Run: `npx tsc --noEmit && npx eslint src/hooks/useMenuItems.ts src/config/menuConfig.ts src/types/chassis.ts --max-warnings 0`
Expected: 0 错误

- [ ] **Step 6: 提交**

```bash
git add src/hooks/useMenuItems.ts src/config/menuConfig.ts src/types/chassis.ts
git commit -m "refactor(menu): converge to unified permission check + feature flag (drop temp enabled)"
```

---

## Task 7: 隔离 AI god-store 在 feature flag 后

把 5 个 workbench 对 `useAgentStore` 和 `AIDraftOverlay`/`AIDraftButton` 的引用隔离在 `AI_DRAFT` flag 后。flag 默认关(D2 已拍板不移植拟真自主 Agent)。**不删除代码,仅隔离**——待后续 Track A 启发式就绪再决定。

**Files:**
- Modify: `src/pages/dashboard/workbenches/PMWorkbench.tsx`
- Modify: `src/pages/dashboard/workbenches/DevWorkbench.tsx`
- Modify: `src/pages/dashboard/workbenches/QAWorkbench.tsx`
- Modify: `src/pages/dashboard/workbenches/ExecWorkbench.tsx`
- Modify: `src/pages/dashboard/workbenches/ProductManagerWorkbench.tsx`

> **关键约束(React hooks 规则):** `useAgentStore()` 必须在组件顶层无条件调用,不能放进 `if` 内。安全模式:顶层调用所有 hook → 用 `aiDraftEnabled` 守卫**派生状态**和 **JSX 渲染**,而非跳过 hook 调用。

- [ ] **Step 1: 以 PMWorkbench 为模板,确立统一改造模式**

读 `src/pages/dashboard/workbenches/PMWorkbench.tsx`,定位:
- `import { useAgentStore }` 行
- `import { AIDraftOverlay }` / `import { AIDraftButton }` 行
- `const agentStore = useAgentStore()` 行
- JSX 中 `<AIDraftOverlay />` / `<AIDraftButton />` 行

改造(统一模式):

```tsx
// src/pages/dashboard/workbenches/PMWorkbench.tsx —— 顶部 import 加
import { useFeatureFlag } from '@/hooks/useFeatureFlag'
// (useAgentStore, AIDraftOverlay, AIDraftButton 的 import 保留)

export const PMWorkbench = () => {
  const aiDraftEnabled = useFeatureFlag('AI_DRAFT')   // ← 新增
  const agentStore = useAgentStore()                  // ← hook 仍在顶层无条件调用

  // agent 相关派生状态:用 aiDraftEnabled 守卫,flag 关时给安全默认值
  // 例如(按实际字段调整):
  // const draftText = aiDraftEnabled ? agentStore.draftText : ''

  return (
    <div>
      {/* ... 工作台主体不变 ... */}

      {/* AI Draft 仅在 flag 开启时渲染 */}
      {aiDraftEnabled && (
        <>
          <AIDraftOverlay />
          <AIDraftButton />
        </>
      )}
    </div>
  )
}
```

- [ ] **Step 2: 对 DevWorkbench / QAWorkbench / ExecWorkbench / ProductManagerWorkbench 逐一应用相同模式**

每个文件:
1. 读文件,确认 `useAgentStore` + `AIDraft*` 引用位置
2. 加 `import { useFeatureFlag }`
3. 顶层加 `const aiDraftEnabled = useFeatureFlag('AI_DRAFT')`
4. agent 相关派生状态用 `aiDraftEnabled` 守卫(给安全默认值)
5. `<AIDraftOverlay />` + `<AIDraftButton />` 包在 `{aiDraftEnabled && (...)}` 内
6. **确保所有 hook 仍在顶层无条件调用**(不得把 `useAgentStore()` 移入条件分支)

- [ ] **Step 3: 类型 + lint 检查**

Run: `npx tsc --noEmit && npx eslint src/pages/dashboard/workbenches/ --max-warnings 0`
Expected: 0 错误

- [ ] **Step 4: 运行测试**

Run: `npx vitest run`
Expected: 全绿(关注 dashboard 测试;若测试断言了 AIDraft 渲染,需 mock `VITE_FEATURE_AI_DRAFT=true` 或调整断言)

- [ ] **Step 5: 提交**

```bash
git add src/pages/dashboard/workbenches/
git commit -m "feat(feature-flag): isolate AI god-store behind AI_DRAFT flag (D2 compliance, default off)"
```

---

## Task 8: 全量验证 + 更新基线文档

最终确认三门全绿,并更新诚实基线记录阶段 0 完成。

**Files:**
- Modify: `docs/HONEST-BASELINE-2026-06-29.md`(追加阶段 0 完成记录)

- [ ] **Step 1: 全量三门检查**

Run: `npx tsc --noEmit`
Expected: 0 错误

Run: `npx eslint . --ext ts,tsx --max-warnings 0`
Expected: 0 错误

Run: `npx vitest run`
Expected: 全绿(原有 217 + 新增 permissions/Can/features/useFeatureFlag 测试)

- [ ] **Step 2: 手动验证要点(可选,若 dev server 可起)**

- 登录后:侧边栏仅显示 6 个核心页(dashboard/projects/tasks/test/documents/changes),18 个未实现项不显示
- 直接访问 `/admin/users`:跳转 `/403`(因无 `user:write` 权限,且 flag 关)
- 拥有对应权限的用户:可访问对应路由
- AI god-store:AIDraft 按钮不显示(AI_DRAFT flag 默认关)

- [ ] **Step 3: 更新诚实基线文档**

在 `docs/HONEST-BASELINE-2026-06-29.md` 末尾追加:

```markdown
---

## 九、阶段 0 完成记录

**契约优先治理 阶段 0(前端单边基础设施)已完成:**
- [x] 统一 UserRole 为单一 Zod 来源(删除 types/global.ts enum)
- [x] 激活 RequirePermissions 路由守卫(业务路由按权限串 gating)
- [x] `<Can>` 声明式操作级权限组件
- [x] feature flag 系统(强类型 key + env 驱动,fail-safe 默认关)
- [x] 18 个空壳菜单收敛为 feature flag 驱动
- [x] AI god-store 隔离在 AI_DRAFT flag 后(D2 合规)
- [x] 权限判定核心 lib/permissions.ts(SUPER_ADMIN 旁路 + 显式 AND/OR)

**质量门禁:** tsc 0 / eslint 0 / vitest 全绿
**下一步:** 阶段 1(任务模块)—— 待后端确认 TaskResponse 契约后,删 task-adapter、schema union→string、应用 `<Can>` 到任务写操作。
```

- [ ] **Step 4: 提交**

```bash
git add docs/HONEST-BASELINE-2026-06-29.md
git commit -m "docs(baseline): record stage-0 completion (permission infra + AI isolation)"
```

---

## 自检结果(写计划后)

**1. Spec 覆盖:**
- 第四节「阶段0:基础设施 + 止血」全部覆盖:Track B 框架(UserRole/守卫/Can/flag)= Task 1/2/3/4/5/6;护栏 fail-loud 的 flag 部分 = Task 3/6;AI god-store 隔离 = Task 7。
- 第五节 5.1 fail-loud 的 **ZodError 捕获闭环**:本阶段不涉及(那是 schema 层改动,属于 Track A 阶段 1+ 模块级工作,届时单独处理)。
- 5.3 回滚机制:本阶段无契约切换,不涉及。

**2. 占位符扫描:** 无 TBD/TODO;所有代码步骤含完整代码。Task 7 对 5 个 workbench 用统一模式 + 完整示例(模式相同,重复会冗余,但给了安全模式说明 + 关键约束)。

**3. 类型一致性:** `can(userPerms, required, any, roleCodes)` 在 Task 1 定义,Task 2/6 使用,签名一致;`FeatureKey` 在 Task 3 定义,Task 1(chassis)和 Task 6 使用;`isFeatureEnabled` / `useFeatureFlag` 跨任务一致;`RequirePermissions` 复用现有签名(permissions: string[], any?: boolean)。

**4. 已有地基复用(关键):** 计划基于实测发现 `RequirePermissions` 已实现(非死代码)、`useHasPermission` 已存在、`/403` 路由已存在、role-adapter 已有 SUPER_ADMIN 旁路 —— 故 Task 5 是"接线"而非"重写",Task 1 是"集中化"而非"从零造"。
