# 数据访问层

目标数据流是固定的四段管道（`CLAUDE.md:28`）：

```text
组件 → query/mutation hook → api/modules → request.ts
```

每段职责单一、可独立测试。以项目域为参照：`ProjectList → useProjects → projectApi.getProjectList → request.ts`。

## 管道三件套：Query + Zod + adapter

以 `useProjects` 为例（`src/hooks/useProject.ts:23-38`）：

1. **queryKey 携带参数**：`['projects', params]`——同一参数列表的并发请求由 TanStack Query 去重，参数变化即新缓存条目。
2. **Zod 在网络边界校验**：`PageResultSchema(ProjectDtoSchema).parse(raw)`——HTTP 响应体在进入应用前必须通过 DTO Schema；分页容器是泛型的（`src/lib/pagination.ts`，`src/hooks/useProject.ts:28`）。
3. **adapter 完成 wire ⇄ domain 映射**：`toDomainProject` 把后端 DTO 形态转成前端领域类型（`src/hooks/useProject.ts:29-35`）；写路径反向使用 `toDtoProject`（`src/hooks/useProject.ts:62-63`）。adapter 单测齐全（`src/lib/__tests__/project-adapter.test.ts` 等十余个）。

目录分工：

| 目录 | 角色 |
|---|---|
| `src/schemas/` | DTO 的 Zod Schema 与 `z.infer` 类型；**`UserRole` 等前端规范类型的唯一来源**（`src/schemas/auth.ts:1-10`） |
| `src/lib/*-adapter.ts` | wire ⇄ domain 双向映射（project/task/change/document/test/search/role/notification 等，目录实测） |
| `src/types/` | 领域类型（部分为 schemas 的 re-export 保持兼容，`src/schemas/auth.ts:5-6` 注释） |
| `src/hooks/` | 领域数据钩子；**组件访问服务端数据的唯一入口**（`no-restricted-imports` 禁止组件直连 `@/api/*` 是目标门禁，`CLAUDE.md:73`） |

## 读与写的约定

- **读**：`useQuery` + `enabled` 条件化（如 `useProject(id)` 的 `enabled: !!id && enabled`，`src/hooks/useProject.ts:43-53`）。
- **写**：`useMutation` + `onSuccess` 里按 queryKey 前缀 `invalidateQueries`（如更新项目失效 `['projects']` 与 `['project', id]` 两条，`src/hooks/useProject.ts:77-89`；成员新增/移除失效 `['project-members', projectId]` 与 `['project', projectId]`（详情）两条，`src/hooks/useProject.ts:167-180,202-214`；成员改角色仅失效 `['project-members', projectId]`，`src/hooks/useProject.ts:185-197`。注意统计查询 `['project-statistics', projectId]`（`src/hooks/useProject.ts:221`）在全仓没有任何失效点，缓存刷新只能等 `staleTime` 过期后随重新挂载触发）。
- **QueryClient 全局默认**：`retry: false`、`refetchOnWindowFocus: false`、`staleTime` 5 分钟（`src/lib/query-client.ts:29-38`）。

## 错误呈现：单层原则

- 传输层（`request.ts`）只把错误**归一化成类型化 `ApiError` 并抛出**，不弹 toast（`src/api/request.ts:1-11`）。
- `src/lib/query-client.ts` 订阅 QueryCache 与 MutationCache 的 error 事件，是**唯一**的意外错误 toast 层：401 静默（交给刷新/跳转机制），problem+json 优先展示 `title`、`detail` 显著不同才附加；单个查询可用 `meta: { silent: true }` 退出（`src/lib/query-client.ts:14-27,42-57`）。
- **预期业务错误**（校验、未找到等）在组件内处理；`Result<T,string>` 类型（`src/types/result.ts`）只用于预期的领域性返回——如 `useAuthStore.login` 返回 `Result<LoginResponse, string>` 供登录页展示失败原因（`src/stores/useAuthStore.ts:38-42,167-197`）。

## 客户端状态边界（zustand）

原则：**Zustand 只放 UI/临时态——选中项、视图模式、拖拽态、主题、语言；绝不缓存服务端列表/实体**（`CLAUDE.md:31`）。当前各 store：

| Store | 职责 | 备注 |
|---|---|---|
| `useAuthStore` | 会话 + 权限（见 [认证与 RBAC](auth-and-rbac.md)） | 权限数组属会话快照，非业务缓存 |
| `useThemeStore` | 主题模式（dark/light/system）+ 角色 accent 应用 | `src/stores/useThemeStore.ts:1-20` |
| `useLocaleStore` | 语言偏好 | 有对应测试 |
| `useCopilotStore` | AI Copilot / AIDraft 演示运行时 | **demo-only，受 `VITE_AGENT_MOCK` 门控，不写真实业务库**；由原 712 行 god-store 收敛而来（`src/stores/useCopilotStore.ts:1-13`） |
| `useWorkspaceStore` | 工作台聚合数据 | **遗留反模式**：在 store 内缓存服务端实体与 loading 计数（`src/stores/useWorkspaceStore.ts:12-22`），新代码勿仿 |
| `useScopeStore` | 角色预览/审计缓冲 | `@deprecated` 死代码，待移除（`src/stores/useScopeStore.ts:1-8`） |

## URL 状态

可分享的过滤/排序/分页/激活 Tab 应进 URL search params（`CLAUDE.md:32` 的目标约定）；仓库未提供统一的 useSearchParams 封装（未找到），各页面自行处理。

## 安全相关工具

- `src/utils/security.ts`（XSS 防护相关工具，配套测试 `sanitizeHighlight.test.ts`）与 `dompurify` 依赖（`package.json:33`）用于内容净化。
- token 存取封装在 `src/utils/auth.ts`，localStorage 访问经 `SecureStorage`（`src/utils/storage.ts`，配套测试 `storage.test.ts`）；依赖 `crypto-js`（`package.json:29`）。
