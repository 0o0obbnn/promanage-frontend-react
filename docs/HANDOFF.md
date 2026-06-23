# ProManage React 前端 — 开发交接文档

> **写给**:Antigravity(或其他接手的开发者/AI)
> **写于**:2026-06-12
> **一句话**:这是一个从 Vue+AntD 重构为 React 的项目管理系统前端。方向已定、地基已铺、第一个模块(认证+地基)已做完,接下来按模块逐个推进。

---

## 一、项目是什么

ProManage 是一个**多角色协同的研发项目管理平台**。核心价值:在一个"项目"容器内,**文档/任务/变更/测试 强关联**(叫"关联链"),变更能**启发式分析影响范围**(Track A:展示依据+置信度,人工确认),按角色差异化呈现工作台。

**技术栈**:
- 前端:React 19 + TypeScript(strict) + TanStack Query 5 + Zustand 5 + Radix UI + Tailwind CSS + react-router-dom 6 + Zod + Vite
- 后端:Spring Boot 3 + PostgreSQL + RabbitMQ + MinIO + Redis
- 前后端通过 REST API 通信,`/api` 代理到 `localhost:8080`

**仓库结构**:
```
/Users/liuyibin/project/promanage/
├── promanage-frontend/          ← 旧版 Vue 3 + Ant Design (参考,不改)
├── promanage-frontend-react/    ← 新版 React (你在看的这个)
├── promanage-backend/           ← 后端
├── essential-docs/              ← 历史快照，仅供追溯
└── materials/                   ← 历史报告
```

当前权威边界：

- 产品、共享需求、数据库、API：`promanage-backend/docs/`
- Vue 旧版实现与设计参考：`promanage-frontend/docs/`
- React 范围、架构、模块详设和实施状态：本仓库 `docs/`
- `essential-docs/`：历史快照，不作为实现依据

---

## 二、已经做了什么

### 2.1 评估阶段(已完成,产出 4 份文档)

| 文档 | 回答什么 | 位置 |
|---|---|---|
| 产品方向评审 | 大方向对不对?角色/AI/范围怎么定? | `docs/PRODUCT-DIRECTION-REVIEW.md` |
| 功能全景设计 | 系统有哪些功能?每块做什么? | `docs/FUNCTIONAL-DESIGN.md` |
| 架构评审 | 怎么实现?旧版有什么债? | `docs/ARCHITECTURE-REVIEW.md` |
| 首期范围规格 | 首期建什么?建造顺序?DoD? | `docs/REACT-REWRITE-SCOPE.md` |

### 2.2 模块详设阶段(已完成,11 份文档)

每个模块都有**字段级详设**(8 节模板:评估结论/生命周期/数据字典 FE-BE 对齐/状态机/关联/缺口/目标+首期/旧版对照):

```
docs/module-specs/
├── change-management.md         🟢 变更管理
├── project-management.md        🟢 项目管理
├── task-management.md           🟡 任务管理
├── document-management.md       🔴 文档/知识库
├── test-management.md           🔴 测试管理
├── notification-inbox-feed.md   🟡 通知+收件箱+Feed
├── workbench-dashboard.md       🟡 工作台/仪表盘
├── auth-user-permission-org.md  🟡 认证/用户/权限/组织
├── search.md                    🟡 搜索
├── _relations-and-traceability.md  🔴 关联链(横切)
└── _completeness-scan.md           总览索引+评分
```

评分:🟢=backing 完整可做 🟡=部分 🟴=后端缺表/字段漂移严重

### 2.3 后端对齐硬伤清单

`docs/backend-alignment-issues.md` — 15 条 P0/P1 硬伤,按模块归集。**这些不是前端单边能解的**,需要和后端对齐。

### 2.4 代码实施阶段(Task 0: 认证+地基,已完成)

12 个 commit,166 tests pass,0 type errors。具体改了什么见下文§三。

---

## 三、当前代码状态

### 3.1 已完成的改造(Task 0: 认证+地基)

| 改造 | Before | After |
|---|---|---|
| `request.ts` 错误处理 | 11 处 `showError` 直接弹 toast | 抛 typed `ApiError`,toast 由 `QueryCache.onError` 统一 |
| 请求去重 | `requestDeduplication`(last-wins,丢数据) | **已删除**。TanStack Query 原生合并 |
| Token 刷新 | `tokenRefreshManager`(双路径+竞态) | **已删除**。`request.ts` 内单 `refreshPromise` |
| `substring(5)` | 散落 3 处 | 集中 `role-adapter.ts` 1 处 + 显式映射表 |
| 幽灵角色 | `VIEWER` + `TESTER='QA'` | **已删除**。9 个真实角色 |
| Login 页面 | 直接 `authApi.login()` + `try/catch` | `useMutation`(TanStack Query) |
| 路由守卫 | 2 个二态组件 | `RequireAuth` + `RequirePermissions` + `PublicOnly` |
| Zod | 未安装 | 已安装,auth 类型边界校验 |

### 3.2 新增文件清单

```
src/
├── lib/
│   ├── errors.ts              # typed ApiError
│   ├── role-adapter.ts        # 后端 roleCode → 前端 UserRole 归一化
│   └── query-client.ts        # QueryClient + 集中 onError
├── schemas/
│   └── auth.ts                # Zod schemas(LoginResponse, UserInfo, UserRole)
├── routes/
│   └── composable-guards.tsx  # RequireAuth / RequirePermissions / PublicOnly
```

### 3.3 已删除文件

```
src/utils/tokenRefreshManager.ts      ← 双路径刷新(有竞态)
src/utils/requestDeduplication.ts     ← 错误去重(丢数据)
src/utils/__tests__/tokenRefreshManager.test.ts
src/pages/dashboard/workbenches/ViewerWorkbench.tsx 的 import (幽灵角色)
```

### 3.4 修改的文件

```
src/api/request.ts             ← 重写(纯 transport,不弹 toast)
src/App.tsx                    ← 用 createAppQueryClient()
src/stores/useAuthStore.ts     ← 用 normalizeRoleCode,不再 substring(5)
src/stores/useScopeStore.ts    ← UserRole 从 schemas/auth 导入
src/hooks/useEffectiveRole.ts  ← 用 getPrimaryRole,不再 substring/as
src/types/global.ts            ← UserRole 枚举删 VIEWER/TESTER
src/pages/auth/Login.tsx       ← useMutation 替代直接 api 调用
src/routes/guards.tsx           ← 委托 composable-guards
src/pages/dashboard/index.tsx  ← 删 ViewerWorkbench import + case
```

### 3.5 质量状态

- **测试**:21 files, 166 tests, 0 failures
- **TypeScript**:0 errors (`tsc --noEmit`)
- **ESLint**:新增 `no-explicit-any`/`no-non-null-assertion`/`consistent-type-assertions` 规则(待手动加到 `eslint.config.js`,见§七)

---

## 四、已锁定的 3 项方向决策(不可逆,不要推翻)

| # | 决策 | 具体内容 |
|---|---|---|
| D1 | **角色模型** | RBAC 为权限权威(后端),画像(PM/Dev/QA/Exec…)为派生工作台视图(不参与 gating)。用 `lib/role-adapter.ts` 做边界归一化。 |
| D2 | **AI 范围** | 只做 Track A(启发式+人工确认)。不移植 712 行拟真自主 Agent。Track B(LLM)仅留功能开关。 |
| D3 | **首期范围** | 9 核心页 + 后端已验证契约。Analytics/Subscriptions/ES 全文/协同编辑/外部角色进 feature flag。 |

---

## 五、怎么做才是正确的(架构规则)

### 5.1 数据流(铁律)

```
组件 → useXxxQuery / useXxxMutation (hooks) → api/modules/* → request.ts
         ↑ TanStack Query                    ↑ Zod 校验       ↑ 纯 transport
```

- **服务端数据** → TanStack Query(`useQuery`/`useMutation`)
- **客户端状态** → Zustand(选中项、视图模式、拖拽、筛选、主题、locale)
- **URL 状态** → search params(筛选/排序/分页/active tab)
- **绝不**在 Zustand store 里缓存服务端列表/实体
- **绝不**在组件/页面里直接 `import` `@/api/*`(用 hooks)

### 5.2 错误处理(单一层)

- `request.ts` 只抛 `ApiError`,**绝不弹 toast**
- `QueryCache.onError`/`MutationCache.onError` 处理未预期错误(全局 toast)
- 预期领域错误(验证/权限/冲突)在组件里处理
- 用 `meta: { silent: true }` opt-out 某个 query 的全局 toast

### 5.3 类型安全

- 边界用 **Zod** 校验(后端响应 → `z.infer` 出类型)
- 信封 `ApiResponse<T = unknown>`,不 `any`
- 枚举用**字符串字面量联合**(不用 TS `enum`,除非已有)
- 枚举 `string`(前端) vs `int`(后端)用边界 adapter 映射
- 禁 `any`/`as`/`@ts-ignore`(ESLint error)

### 5.4 组件组织

```
components/ui/*           ← 无业务基础件(Radix + CVA + cn)
components/<domain>/*     ← 业务组件
pages/<area>/components/* ← 页面私有组件(就近放)
```

- 容器/展示拆分
- 单文件 < 300-400 行
- 不用 ant-design-vue 的命令式 API(Modal.confirm / message.success)
- 用 `sonner` toast + Radix dialog

### 5.5 路由与权限

- 导航从路由表派生(单一真源)
- `useEffectiveRole()` 是角色唯一来源
- 守卫用 `RequireAuth`/`RequirePermissions`/`PublicOnly`(composable)
- 权限检查显式声明 AND/ANY(不用隐式 OR)
- SUPER_ADMIN 旁路集中到一个谓词

### 5.6 每个模块的"正确流程"

1. **Zod schema** → 定义 wire DTO + domain 类型
2. **adapter** → wire ⇄ domain(枚举映射、tags、关联)
3. **`useXxxQuery`/`useXxxMutation`** → TanStack Query hooks
4. **页面** → 容器/展示拆分,只用 hooks
5. **验证** → 跑 app + `contract-diff` + adapter/hooks 单测

---

## 六、下一步做什么(建造顺序)

### 第 1 个项目管理模块 🟢(推荐第一个业务模块)

**为什么是它**:它是容器——任务/文档/变更/测试全挂 `project_id`。backing 完整(契约 7/8),没有 🔴 后端阻塞。

**做什么**:
1. Zod schema:Project / ProjectMember / ProjectActivity / ProjectStatistics / ProjectQueryParams
2. adapter:status/priority/type int↔string 映射
3. `useProjectQuery` / `useProjectMutation`(TanStack Query)
4. 页面:项目列表 / 详情 / 成员管理
5. 注意:成员角色用 `role_id`(后端 FK),不用 FE 臆造的 `ProjectRole` 枚举

**详设**:见 `docs/module-specs/project-management.md`

### 第 2 个变更管理模块 🟢

**为什么**:backing 完整(三表齐),在这里建"全局关联面板 `RelationPanel`"(产品护城河)。

**注意**:影响分析模型 FE≠BE,需先和后端对齐(P0 第 4 条)。

**详设**:见 `docs/module-specs/change-management.md`

### 之后

任务 → 文档核心 → 测试核心 → 通知 → 工作台 → 搜索

### 铁律

- **一次只动一个模块**,完善→修复→验证→通过,再下一个
- 🔴 后端阻塞项 → 进 feature flag + 记 `backend-alignment-issues.md`,不卡进度
- 每个模块做完跑 `contract-diff` 守契约

---

## 七、待手动处理的 1 件事

在 `eslint.config.js` 的 `rules` 块里(在 `'@typescript-eslint/no-unused-vars': [...]` 后面)加 3 行:

```javascript
'@typescript-eslint/no-explicit-any': 'error',
'@typescript-eslint/no-non-null-assertion': 'error',
'@typescript-eslint/consistent-type-assertions': ['error', { assertionStyle: 'never' }],
```

原因:项目有 `config-protection` hook 禁止程序化修改 `eslint.config.js`,需要手动加。

---

## 八、关键文件速查

| 文件 | 用途 |
|---|---|
| `CLAUDE.md` | 本仓编码规则(每会话加载) |
| `docs/PRODUCT-DIRECTION-REVIEW.md` | 方向评审(为什么这么做) |
| `docs/FUNCTIONAL-DESIGN.md` | 功能全景(系统长什么样) |
| `docs/ARCHITECTURE-REVIEW.md` | 架构评审(旧版有什么债) |
| `docs/REACT-REWRITE-SCOPE.md` | 首期范围+建造顺序+DoD |
| `docs/module-specs/*.md` | 每模块字段级详设 |
| `docs/backend-alignment-issues.md` | 后端硬伤清单(交后端) |
| `src/lib/role-adapter.ts` | 角色归一化(替代 substring) |
| `src/lib/query-client.ts` | QueryClient + 集中 onError |
| `src/lib/errors.ts` | typed ApiError |
| `src/schemas/auth.ts` | Zod auth schemas |
| `src/api/request.ts` | Axios 纯 transport(不弹 toast) |
| `src/stores/useAuthStore.ts` | 认证状态(客户端) |
| `src/hooks/useEffectiveRole.ts` | 角色唯一来源 |
| `src/routes/composable-guards.tsx` | 可组合路由守卫 |

---

## 九、已知的后端硬伤(不归前端解,但要知道)

详见 `docs/backend-alignment-issues.md`。最关键的 3 条:

1. **V1→V2 schema 迁移未完成**:文档评论/目录/关联/锚点/协同 在 V2 无表
2. **Bug/TestPlan/Sprint 零后端**:Controller 在,表没有
3. **角色权威未规范化**:无生产 `tb_role` 种子,`ROLE_*` 码混乱重复

前端对策:用边界 adapter 兜底,缺失能力进 feature flag。

---

## 十、质量红线(每次提交必须过)

```bash
npx tsc --noEmit          # 0 errors
npx vitest run            # 全绿
grep "showError" src/api/request.ts    # CLEAN
grep "substring(5)" src/              # 仅 role-adapter.ts
```

---

**你接手后的第一件事**:读 `CLAUDE.md`(编码规则) + `docs/REACT-REWRITE-SCOPE.md`(范围) + `docs/module-specs/project-management.md`(下一个要做的模块详设)。然后按§六的顺序推进。
