# 测试与工程化

## 脚本与质量门禁

`package.json:7-15` 定义的全套命令：

```bash
pnpm dev        # 开发服务器 :5173（/api 代理 → :8080）
pnpm build      # tsc 类型检查 + vite build —— 类型错误即构建失败
pnpm type-check # tsc --noEmit
pnpm lint       # eslint --max-warnings 0（零警告门禁）
pnpm test       # vitest
pnpm gen:api    # openapi.json → src/api/generated/api-types.ts
npx playwright test  # E2E（需先起 dev server；命令出处 CLAUDE.md:8-18）
```

门禁语义（`CLAUDE.md:20`）：`--max-warnings 0` 保持零警告（旧 Vue 仓库曾容忍 620 条警告，禁止回退）；tsconfig 已开 `strict` + `noUncheckedIndexedAccess` + `noUnusedLocals/Parameters`，保持开启。lint 还要求把 `no-explicit-any` / `no-non-null-assertion` / `consistent-type-assertions` 置为 error（`CLAUDE.md:73`）；现存 I/O 边界的少量断言均带理由注释与定点 `eslint-disable-next-line`（如 `src/api/request.ts:124-126`）。`docs/HONEST-BASELINE-2026-06-29.md` 记录了 lint 从 103 error 清零的止血过程。

## 单元/组件测试（vitest）

- 运行器 vitest 2 + @testing-library/react + jsdom（`package.json:52-53,67,69`）；配置文件 `vitest.config.ts` 与全局 setup `src/tests/setup.ts`（仓库实测存在）。
- 测试与源码同目录共置 `__tests__/`。实测 `find src -name '*.test.*' -o -name '*.spec.*'` 共 **45 个测试文件**，覆盖面与分层高度对应：
  - adapter/schema 纯逻辑：`src/lib/__tests__/`（project/task/change/document/search/role/notification/test-adapter、errors、pagination、permissions、query-client、a11y 回归等）；
  - store：`src/stores/__tests__/`（auth/theme/locale/scope）；
  - hooks：`src/hooks/__tests__/`（含 useKeyboardShortcuts、useFeatureFlag）；
  - 组件/布局/配置：`components/common/__tests__/`、`layouts/__tests__/`、`config/__tests__/`、`types/__tests__/`、各页面域的 `__tests__/`。
- 风格约定：优先测纯逻辑（adapter/hooks/utils）与组件行为（Testing Library），不为过门槛降覆盖（`CLAUDE.md:75`）。2026-06-29 基线实测为「29 文件 / 217 通过」（`docs/HONEST-BASELINE-2026-06-29.md` §二）；本 wiki 编写时未重新运行全量测试，最新通过数以 `npx vitest run` 实跑为准。

## E2E（Playwright）

`playwright.config.ts` + `e2e/auth.spec.ts`、`e2e/dashboard.spec.ts` 两个用例文件（目录实测）；`vite.config.ts:30-32` 显式忽略对 `playwright-report/`、`test-results/` 的监听，避免报告产物干扰 HMR。

## 构建与产物

- 手动分包（`vite.config.ts:16-25`）：`react-vendor` / `query-vendor` / `ui-vendor` / `editor-vendor`（md-editor）/ `sheet-vendor`（xlsx）/ `doc-vendor`（docx-preview），`chunkSizeWarningLimit` 1200。
- 路径别名 `@/*` → `src/*`（`vite.config.ts:9-13`）。
- 类型检查独立于打包先行执行（`tsc &&`，`package.json:9`）。

## 特性开关与配置

`src/config/features.ts` 定义特性开关（配套 `useFeatureFlag` hook 与测试）；导航中未实现的路由挂 `featureFlag` 默认关闭，不进生产导航（`src/config/menuConfig.ts:11-15`）。AI Copilot 演示由 `VITE_AGENT_MOCK` 门控（`src/stores/useCopilotStore.ts:8-10`）。

## 仓库文档地图

| 文档 | 用途 |
|---|---|
| `CLAUDE.md` | 团队工程约定：命令、后端契约、目标架构、角色/权限决策、移植债务清单、质量门禁 |
| `PRODUCT.md` | 产品定义：用户、目的、品牌人格（指挥级精确）、设计原则、可访问性 |
| `DESIGN.md` | 设计系统：色板 / 字体 / 圆角 / 间距 token |
| `docs/HONEST-BASELINE-2026-06-29.md` | 以代码实测的诚实现状基线（9 个核心页真实状态） |
| `docs/audits/module-authorization-audit.md` | 模块授权审计 |
| `docs/superpowers/` | plans / specs 工作文档 |
| `README.md` | Vite 模板默认 README（未定制，项目信息以 CLAUDE.md 为准） |

注意：`CLAUDE.md` 的 "Ported debt" 一节描述的是从 Vue 迁移时点的债务；其中多项（拦截器弹 toast、requestDeduplication、tokenRefreshManager、agent god-store、双通知服务）在当前代码已修复或删除（`src/utils/` 现仅 cn/diff/storage/security/auth；`src/services/` 仅剩 telemetry），阅读时以代码现状为准。

## 遗留与已知问题（实测汇总）

- `useWorkspaceStore` 在 store 内缓存服务端聚合数据，偏离「服务端状态归 Query」的目标架构（`src/stores/useWorkspaceStore.ts:12-22`）。
- `useScopeStore` 为 `@deprecated` 死代码，保留仅为测试兼容（`src/stores/useScopeStore.ts:1-8`）。
- 任务域存在无后端支撑的 Sprint/SubTask 调用（`docs/HONEST-BASELINE-2026-06-29.md` §三.2）。
- `DefaultLayout.tsx:100` 出现 `typeof useAuthStore.getState.prototype.userInfo` 这类异常类型写法（文件实测），属可清理项。
