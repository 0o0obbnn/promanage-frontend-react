# 认证与 RBAC 权限

## 权限模型（已决策）

**RBAC 是权限权威；画像（PM/Dev/QA/Exec…）只是派生的工作台视图，不是权限角色**（2026-06-12 决策，`CLAUDE.md:41`）。前端不做权限发明：权限串是弱类型 `string`，以后端返回为准（`src/lib/permissions.ts:4-6`）；后端角色权威尚未规范化（`ROLE_*` 前缀、别名重复），因此归一化收敛在一个边界适配器里完成。

## 角色规范化（唯一来源）

- **`UserRole` 联合类型的唯一来源是 `src/schemas/auth.ts`**：9 个角色的 zod enum——`SUPER_ADMIN / PROJECT_MANAGER / EXECUTIVE / PRODUCT_MANAGER / DEVELOPER / QA / EXTERNAL_VENDOR / EXTERNAL_AUDITOR / EXTERNAL_CUSTOMER`（`src/schemas/auth.ts:11-21`）。注释明确：删除了幽灵角色 `VIEWER` 与 `QA` 的重复值 `TESTER`；画像轴只决定默认工作台视图，不参与权限 gating。
- **`src/lib/role-adapter.ts`** 承担后端脏 roleCode → 前端规范角色的映射：剥 `ROLE_` 前缀，别名去重（`TESTER→QA`、`PM/MANAGER→PROJECT_MANAGER`、`ADMIN→SUPER_ADMIN`），未知码返回 `null` 快速失败而非静默默认（`src/lib/role-adapter.ts:13-35`）。`getPrimaryRole` 取首个规范化角色，`SUPER_ADMIN` 优先（`src/lib/role-adapter.ts:41-50`）。
- **`useEffectiveRole()`** 是生效角色的单点 hook：`userInfo` → `getPrimaryRole`（`src/hooks/useEffectiveRole.ts:8-12`），供导航、工作台调度与主题使用，替代散落各处的 `roleCode.substring(5)` 模式。

## 登录态与权限加载（useAuthStore）

`src/stores/useAuthStore.ts` 是会话状态的唯一 store：

- **login**：调 `authApi.login` → 写 token/refreshToken/userInfo（token 经 `utils/auth` 持久化，userInfo 经 `SecureStorage` 存 localStorage）→ 立即拉取权限，权限失败则整体回滚登出（`src/stores/useAuthStore.ts:167-197`）。
- **权限拉取**：`fetchUserPermissions` 自带单飞 Promise（同 token 复用）与 2 次重试，会话变更时作废结果（`src/stores/useAuthStore.ts:80-132`）；状态机 `idle/loading/loaded/failed` 驱动路由守卫 UI。
- **hasPermission**：`SUPER_ADMIN` 直接旁路，否则查权限数组（`src/stores/useAuthStore.ts:156-165`）。
- **restoreFromLocalStorage**：启动时恢复会话；localStorage 里的 userInfo 先过 `UserInfoSchema.safeParse`，校验失败即丢弃，防止伪造 roles 注入 state（`src/stores/useAuthStore.ts:237-265`，调用点 `src/main.tsx:10`）。

## 权限判定核心（lib/permissions.ts）

共享判定点集中了 SUPER_ADMIN 旁路与显式 AND/OR 语义（`src/lib/permissions.ts:1-7`）：`isSuperAdmin` / `hasAnyPermission`(OR) / `hasAllPermissions`(AND) / `can(userPerms, required, any, roleCodes)` 统一入口（`src/lib/permissions.ts:10-40`）。

## 纵深防御三防线

| 防线 | 实现 | 证据 |
|---|---|---|
| **路由守卫** | `RequireAuth`（无 token → 登录页；有 token 时触发权限确保加载）；`RequirePermissions`（loading 时显示"Checking permissions..."，failed 提供重试，未授权 → `/403`；`any` prop 显式声明 OR/AND，默认 OR）；`PublicOnly`（已登录者访问登录页跳工作台） | `src/routes/composable-guards.tsx:11-84` |
| **菜单过滤** | `SYSTEM_MENU_CONFIG` 导航单源：4 个语义分组（collaboration/quality/communication/admin），`permissions` 字段过滤，未实现路由挂 `featureFlag` 默认关，`meta.roles` 做角色适配（`src/config/menuConfig.ts:11-21`） | 管理中心折叠为 children 子菜单（`src/config/menuConfig.ts:35-42`） |
| **组件内操作** | `src/components/common/Can.tsx` 权限组件（含对应测试 `Can.test.tsx`） | 目录实测 |

路由表中每个业务路由都声明了所需权限，例如 `/projects` 与 `/projects/:id` 要求 `project:view`、`/admin/*` 各子页分别要求 `user:view`/`role:view`/`org:view`/`policy:view`/`audit:view`（`src/routes/index.tsx:64-141`）。守卫与菜单共享同一套权限词汇表（目标：一处一个动作一个权限串，`CLAUDE.md:42`）。

## 角色工作台调度

`/dashboard` 按 `useEffectiveRole()` 的结果把请求分发给 9 个懒加载工作台：PM / Dev / QA / Exec / ProductManager / SuperAdmin(→AdminWorkbench) / ExtAuditor / ExtCustomer / ExtVendor，未知角色走默认分支（`src/pages/dashboard/index.tsx:1-55`，全部 `React.lazy` 按需加载）。这与「角色即界面」的产品原则一致：不同角色看到不同的工作台与导航结构，而非一套界面适配所有人（`PRODUCT.md` "Design Principles" 第 2 条）。

外部角色（`EXTERNAL_*`）在 `AppShell` 中自动解析为亮色主题（`src/layouts/chassis/AppShell.tsx:41-43`），角色 accent 通过 `<html data-role="...">` 数据集 + `applyRoleTheme` 落地（`src/layouts/chassis/AppShell.tsx:51-61`），而非按角色复制 CSS。

## 角色预览的处置

旧的 `previewRole` 角色预览能力已被显式移除消费：`useScopeStore` 标注 `@deprecated` 死代码（无生产消费者、`flushAudit` 是 no-op、dashboard 测试断言显式忽略预览），保留仅为测试兼容，待清理（`src/stores/useScopeStore.ts:1-8`）。产品侧要求：如需保留角色预览，必须是显式、只读、可审计的管理工具（`PRODUCT.md` "角色即界面"）。更深入的授权面审计见 `docs/audits/module-authorization-audit.md`。
