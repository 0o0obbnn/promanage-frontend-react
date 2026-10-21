# 页面域与角色工作台

`src/pages/` 按业务域分目录，页面私有组件放在同级 `components/`（符合 `CLAUDE.md:56` 的组织规则）。以下均为目录实测。

## 布局底盘（先于一切页面）

所有登录后页面渲染在 `DefaultLayout → AppShell` 之内：

- `DefaultLayout`：监听 `auth:expired` 跳登录、注册全局键盘快捷键（`useKeyboardShortcuts`）、挂 `ShortcutHelp` 快捷键帮助与 `Tour` 新手引导、用户菜单（资料/设置/登出）、framer-motion 页面切换动画（`src/layouts/DefaultLayout.tsx:26-91`）。
- `chassis/AppShell`：TopBar（搜索 + Cmd+K 命令面板入口 + 通知未读数，未读数来自 `useNotificationUnreadCount`）+ RoleSidebar（三态：expanded/rail/overlay，⌘B 切换，`src/layouts/chassis/AppShell.tsx:63-77`）+ 主内容区（`src/layouts/chassis/AppShell.tsx:79-106`）。
- 主题与角色落地：`<html>` 上写 `data-role`/`data-theme` + `dark`/`light` class，角色 accent 走 `applyRoleTheme`（`src/layouts/chassis/AppShell.tsx:51-61`）；外部角色自动亮色（`src/layouts/chassis/AppShell.tsx:41-43`）。默认暗色、信息密度优先、零装饰——设计原则见 `PRODUCT.md` 与 `DESIGN.md`（含完整色板/字体 token）。

## 业务域一览

| 域 | 路由 | 内容 | 证据 |
|---|---|---|---|
| 认证 | `/auth/*` | Login / Register / ForgotPassword + SSO 入口组件 `SsoChipRow` | `src/routes/index.tsx:38-54`、`src/pages/auth/` |
| 工作台 | `/dashboard` | 按 role 分发 9 个懒加载工作台（见 [认证与 RBAC](auth-and-rbac.md)）；含 Bento 卡片、CyberProgress、MetricValue 等展示组件与 AIDraftOverlay AI 草稿浮层（草稿预览/纠偏/应用，`src/pages/dashboard/components/AIDraftOverlay/`） | `src/pages/dashboard/index.tsx:1-55` |
| 项目 | `/projects`、`/projects/:id` | 列表/详情、项目表单、成员管理（添加/改角色/移除）、统计卡、风险预警、活动时间线、任务看板（TaskKanbanView）与列表视图、任务详情抽屉、高管组合视图（ExecPortfolioView）、遥测条 | `src/pages/project/` 目录；权限 `project:view`（`src/routes/index.tsx:64-69`） |
| 任务 | `/tasks` | 独立任务工作区 | `src/pages/task/index.tsx`、`src/routes/index.tsx:100-102` |
| 测试管理 | `/test`、`/test/bugs`、`/test/bugs/:id` | 测试计划/用例表单、用例详情抽屉、执行弹窗、缺陷列表与详情 | `src/pages/test/` 目录 |
| 文档中心 | `/documents`、`/documents/:id` | 文件夹树、上传/表单弹窗、状态徽章、Markdown/PDF/Docx/Xlsx/图片五类预览组件、文档 Diff 弹窗、批注侧栏（docx-preview、@uiw/react-md-editor、SheetJS 支撑，依赖见 `package.json:24,30,45`） | `src/pages/document/` 目录 |
| 变更记录 | `/changes`、`/changes/:id` | 变更列表/详情、审批面板（ApprovalPanel）、影响分析面板（ImpactPanel）、状态徽章、表单弹窗 | `src/pages/change/` 目录 |
| 管理后台 | `/admin/*` | 独立 AdminLayout + 用户/角色/组织/策略/审计日志五个子页（创建用户弹窗等） | `src/pages/admin/` 目录、`src/routes/index.tsx:128-142` |
| 沟通 | `/inbox`、`/feed`、`/notifications` | 收件箱、内容流、通知中心（含 UserPicker 选人组件） | `src/pages/inbox|feed|notification/` |
| 其他 | `/search`、`/user`、`/settings`、`/403`、`/500`、`*` | 全局搜索、个人资料、系统设置、错误页（ErrorBoundary/Forbidden/NotFound/ServerError） | `src/pages/search|user|settings|error/` |

注意 `/search`、`/notifications`、`/inbox`、`/feed`、`/user`、`/settings` 路由只要求登录（无 `RequirePermissions` 包裹），与导航配置中的权限过滤互补（`src/routes/index.tsx:104-126`）。

## 通用与基础组件

- `src/components/ui/`：Radix 基件（button/dialog/dropdown-menu/input/label/avatar/command 等）+ CVA 变体 + `utils/cn.ts` 合并类名——不含业务逻辑（`CLAUDE.md:54`）。
- `src/components/common/`：Can 权限组件、CommandPalette（cmdk）、Pagination、BulkActions、ConfirmDialog、AuthImage、ShortcutHelp、shortcutGroups 快捷键注册表。
- `src/components/onboarding/`：Tour 引导与步骤定义（tourSteps）。
- `src/components/chassis/ProjectContextStrip.tsx`：项目上下文条（AppShell 可选开启）。

## 国际化与快捷键

- i18n：i18next 双语资源 zh-CN / en-US，初始语言取 localStorage `promanage-locale`，否则按浏览器语言判定，回退 en-US；插值定界符为 `{}`（`src/locales/index.ts:1-23`）。
- 快捷键：`useKeyboardShortcuts` 全局注册（含帮助面板）；导航项自带 ⌥1..⌥6、⌥I/U/R/S 等捷径（`src/config/menuConfig.ts:22-42`）；命令面板 Cmd+K 是主要快捷操作入口（`PRODUCT.md` "Accessibility"）。

## 可访问性

目标 WCAG AA：暗色主题文本对比度 ≥ 4.5:1、键盘导航、reduced-motion 偏好不依赖动画（`PRODUCT.md` "Accessibility & Inclusion"）；仓库配有 a11y 回归测试（`src/lib/__tests__/a11y-regression.test.ts`）与 eslint-plugin-jsx-a11y（`package.json:60`）。

## 已知现状（诚实基线摘录）

按 `docs/HONEST-BASELINE-2026-06-29.md`（2026-06-29 实测）：项目管理可用；任务管理核心可用但 Sprint/SubTask 是无后端的死调用；部分域存在后端 mock/契约缺失。该文档是理解「页面存在 ≠ 功能可用」的 fastest 入口。
