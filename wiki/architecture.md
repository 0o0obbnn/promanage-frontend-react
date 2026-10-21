# 系统架构

## 整体架构图

```mermaid
graph TD
  subgraph 启动["启动链"]
    MAIN["main.tsx<br/>恢复登录态 (restoreFromLocalStorage)"] --> APP["App.tsx<br/>ErrorBoundary + QueryClientProvider + Toaster"]
  end
  APP --> ROUTER["RouterProvider<br/>routes/index.tsx (createBrowserRouter)"]
  ROUTER --> GUARDS["组合式守卫<br/>RequireAuth / RequirePermissions / PublicOnly"]
  GUARDS --> LAYOUT["DefaultLayout → AppShell 底盘<br/>TopBar + RoleSidebar + CommandPalette + 页面过渡动画"]

  LAYOUT --> PAGES["pages/* 业务页面域<br/>dashboard / project / task / test / document / change / admin / ..."]

  PAGES --> HOOKS["hooks/*<br/>useQuery / useMutation"]
  HOOKS --> SCHEMAS["schemas/*<br/>Zod DTO 边界校验"]
  HOOKS --> ADAPT["lib/*-adapter<br/>wire ⇄ domain 领域适配"]
  SCHEMAS --> API["api/modules/*<br/>每后端控制器一文件 (14 个)"]
  ADAPT --> API
  API --> REQ["api/request.ts<br/>axios 实例 + 拦截器"]
  REQ --> BE[("promanage-backend<br/>:8080 /api/v1")]

  subgraph CST["客户端状态 (zustand)"]
    AUTH["useAuthStore<br/>token/用户/权限"]
    THEME["useThemeStore / useLocaleStore<br/>主题 · 语言"]
  end
  PAGES -.读写.-> AUTH
  PAGES -.读写.-> THEME

  REQ -. "401 单并发刷新<br/>失败广播 auth:expired" .-> REQ
  LAYOUT -. "监听 auth:expired<br/>跳登录页" .-> REQ
```

## 核心模块职责

| 模块 | 职责 | 关键证据 |
|---|---|---|
| `src/main.tsx` → `src/App.tsx` | 启动即恢复本地登录态（`src/main.tsx:10`）；组装 ErrorBoundary、QueryClientProvider、RouterProvider 与全局 Toaster（`src/App.tsx:10-19`） | 单一 Provider 组装点，MotionConfigProvider 包裹全局动效（`src/main.tsx:17-23`） |
| `src/routes/` | 声明式路由表 + 组合式守卫。业务路由统一挂在 `ProtectedRoute` 下的 DefaultLayout，敏感页再包 `RequirePermissions`（如 `/projects` 要求 `project:view`，`src/routes/index.tsx:64-69`） | 守卫实现见 `src/routes/composable-guards.tsx:11-84` |
| `src/layouts/` | `DefaultLayout` 监听 `auth:expired` 跳登录、注册键盘快捷键、挂 Tour 引导（`src/layouts/DefaultLayout.tsx:26-37,85-89`）；`chassis/AppShell` 是唯一布局底盘：TopBar + RoleSidebar + 主区 + 命令面板（`src/layouts/chassis/AppShell.tsx:79-106`） | 外部角色（`EXTERNAL_*`）自动切亮色主题（`src/layouts/chassis/AppShell.tsx:41-43`） |
| `src/pages/` | 按业务域组织的页面与页面私有组件（如 `pages/dashboard/components/AIDraftOverlay/`） | 目录划分见 [页面域与角色工作台](pages-and-domains.md) |
| `src/hooks/` | 数据访问的唯一入口：每个领域一套 `useQuery`/`useMutation`，内部完成 Zod 解析与领域适配（`src/hooks/useProject.ts:23-38`） | 组件不得绕过 hooks 直连 `@/api/*`（`CLAUDE.md:73` 的目标门禁） |
| `src/schemas/` + `src/lib/*-adapter` | 网络边界校验（DTO Schema）与 wire⇄domain 双向适配（`toDomainProject`/`toDtoProject`，`src/hooks/useProject.ts:10-16`） | 领域类型在 `src/types/`，分页用泛型 `PageResultSchema`（`src/lib/pagination.ts`，用法见 `src/hooks/useProject.ts:28`） |
| `src/api/` | `request.ts` 是纯传输层：加 Bearer、解信封、抛类型化 `ApiError`、绝不弹 toast（`src/api/request.ts:1-11`）；`modules/` 14 个文件对应后端控制器 | 详见 [API 层与后端契约](api.md) |
| `src/stores/` | zustand 客户端状态：auth（会话+权限）、theme/locale（UI 偏好）、copilot（AI 演示，`VITE_AGENT_MOCK` 门控）；`useScopeStore` 已标 `@deprecated`（`src/stores/useScopeStore.ts:1-8`） | 约束：服务端列表/实体禁止缓存进 store（`CLAUDE.md:31`） |
| `src/components/` | `ui/` 无业务逻辑的 Radix 基件；`common/` 通用业务件（Can 权限组件、命令面板、分页、AuthImage 等）；`onboarding/` 新手引导 | 分层规则见 `CLAUDE.md:54-57` |
| `src/config/` | `menuConfig.ts` 是导航唯一来源（4 个语义分组 + permissions/featureFlag/meta.roles 过滤，`src/config/menuConfig.ts:11-21`）；`features.ts` 特性开关 | 未实现路由挂 flag 默认关，避免暴露 404（`src/config/menuConfig.ts:14-15` 注释） |

## 关键数据流：一次「项目列表」读取

```mermaid
sequenceDiagram
  participant C as ProjectList 组件
  participant H as useProjects (hook)
  participant A as projectApi (api/modules)
  participant R as request.ts 拦截器
  participant B as 后端 :8080

  C->>H: useProjects(params)
  H->>A: projectApi.getProjectList(params)
  A->>R: get('/api/v1/projects', {params})
  R->>R: 请求拦截器附加 Authorization: Bearer
  R->>B: GET /api/v1/projects
  B-->>R: {code:200, message, data}
  R-->>H: 信封解包：code===200 时直接返回 data
  H->>H: PageResultSchema(ProjectDtoSchema).parse(raw) + toDomainProject 映射
  H-->>C: PageResult<Project>（TanStack Query 缓存，queryKey=['projects', params]）
```

对应代码：`src/hooks/useProject.ts:23-38`、`src/api/modules/project.ts:20-22`、`src/api/request.ts:118-131`。

## 写路径与失效策略

所有 mutation 在 `onSuccess` 中按 `queryKey` 前缀失效相关查询：如更新项目同时失效 `['projects']` 与 `['project', id]`（`src/hooks/useProject.ts:77-89`）。TanStack Query 同时承担请求去重（同一 queryKey 并发只发一次）。

## 错误流（单层呈现）

```text
axios 错误 → toApiError() 解析（problem+json / 旧信封 / 纯文本，src/api/request.ts:84-115）
          → 抛出类型化 ApiError（传输层不弹 toast）
          → query-client.ts 订阅 QueryCache/MutationCache 的 error 事件统一 toast
            （meta: {silent: true} 可按查询退出，src/lib/query-client.ts:42-57）
预期业务错误 → 组件内处理；401 → 单并发刷新，失败广播 auth:expired 由布局跳登录
```

## 架构决策要点（源自仓库文档）

- **两套状态严格分离**：服务端状态归 Query，客户端 UI 态归 Zustand，可分享的过滤/分页/Tab 态放 URL search params（`CLAUDE.md:28-33`）。
- **边界校验、禁裸 any/as**：每个资源走 `zod schema → z.infer → adapter → queryFn`（`CLAUDE.md:36`）；现网代码中 I/O 边界的少量 `as` 均带 `eslint-disable-next-line` 与理由注释（如 `src/api/request.ts:124-126`）。
- **RBAC 是权限权威，画像（persona）只是派生的工作台视图**（2026-06-12 决策，`CLAUDE.md:41`）。
- 已知偏离：`src/stores/useWorkspaceStore.ts` 仍在 store 内缓存工作台聚合数据（含 loading 计数器，`src/stores/useWorkspaceStore.ts:12-22`），属旧模式的遗留面，新代码不应模仿。
