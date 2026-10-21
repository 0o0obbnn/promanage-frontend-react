# ProManage 前端（React 版）

> 一句话定位：**ProManage 多角色项目管理平台的活跃 React 前端**——项目管理、任务追踪、测试管理、文档中心、变更记录与管理后台整合于一个系统，不同角色（PM / 开发 / QA / 高管 / 产品 / 外部三方）通过专属工作台获得与其职责匹配的视图（`PRODUCT.md` "Product Purpose"；角色定位见 `CLAUDE.md:5`）。CLAUDE.md 提及的历史 Vue 3 前端（`../promanage-frontend`）在当前工作区不存在。

## 技术栈

| 类别 | 选型 | 证据 |
|---|---|---|
| 框架 | React 19 + TypeScript 5.8（strict） | `package.json:37`、`package.json:66`；`CLAUDE.md:20` 注明 strict + `noUncheckedIndexedAccess` |
| 构建 | Vite 6 + @vitejs/plugin-react + Tailwind CSS 4（@tailwindcss/vite 插件） | `package.json:68`、`vite.config.ts:6-8` |
| 路由 | react-router-dom 6（`createBrowserRouter`） | `src/routes/index.tsx:1,36` |
| 服务端状态 | @tanstack/react-query 5 | `package.json:23`、`src/App.tsx:2` |
| 客户端状态 | zustand 5（仅 UI/会话态） | `package.json:47`、`src/stores/*` |
| 表单与校验 | react-hook-form + @hookform/resolvers + zod 4 | `package.json:17,46` |
| UI 基件 | Radix UI 原语 + class-variance-authority + lucide-react + sonner（toast） + framer-motion | `package.json:18-23,34`、`src/components/ui/*` |
| HTTP | axios（拦截器层在 `src/api/request.ts`） | `src/api/request.ts:31-38` |
| 文档/表格预览 | @uiw/react-md-editor、docx-preview、xlsx（SheetJS CDN tarball）、dompurify | `package.json:24,30,33,45` |
| 国际化 | i18next + react-i18next（zh-CN / en-US） | `src/locales/index.ts:1-20` |
| 测试 | vitest 2 + @testing-library/react + jsdom；Playwright E2E | `package.json:50,52-53,67,69`；`e2e/` |
| 包管理 | pnpm 11（`pnpm-lock.yaml`、`pnpm-workspace.yaml`） | `package.json:6` |

## 目录结构

```text
promanage-frontend-react/
├── CLAUDE.md / PRODUCT.md / DESIGN.md   # 工程约定、产品定义、设计系统（含色板/字体 token）
├── openapi.json                          # 后端 REST 契约快照（197 个 path）
├── src/
│   ├── main.tsx / App.tsx                # 入口：恢复登录态、Provider 组装
│   ├── routes/                           # createBrowserRouter 路由表 + 组合式守卫
│   ├── layouts/                          # DefaultLayout 与 chassis 底盘（AppShell/TopBar/RoleSidebar）
│   ├── pages/                            # 按业务域分目录：auth/dashboard/project/task/test/document/change/admin/...
│   ├── hooks/                            # useQuery/useMutation 数据钩子（如 useProject.ts）
│   ├── api/                              # request.ts 传输层 + modules/（每后端控制器一文件）+ generated/ 类型
│   ├── schemas/                          # Zod DTO 校验（网络边界），UserRole 的唯一来源
│   ├── lib/                              # adapters（wire⇄domain）、permissions、errors、pagination、query-client
│   ├── stores/                           # zustand：auth/theme/locale/workspace/copilot（scope 已弃用）
│   ├── components/                       # ui/（Radix 基件）、common/、chassis/、onboarding/
│   ├── config/                           # menuConfig 导航单源、features 特性开关
│   ├── locales/                          # zh-CN / en-US 语言包
│   └── types/                            # 领域类型（多为 schemas 的 re-export/领域形态）
├── e2e/                                  # Playwright 用例（auth.spec.ts、dashboard.spec.ts）
└── docs/                                 # HONEST-BASELINE 现状基线、audits/、superpowers/
```

禁止进入 `node_modules/`、`dist/` 等构建产物；`src/pages/**/.remember/` 为工具临时目录，不属于业务代码。

## 快速上手

后端依赖：Web 客户端对应 `../promanage-backend`，开发服务器把 `/api` 代理到 `http://localhost:8080`（`vite.config.ts:33-39`）。

```bash
pnpm install        # 声明的包管理器为 pnpm@11.2.2（package.json:6）
pnpm dev            # Vite 开发服务器，http://localhost:5173（vite.config.ts:29）
pnpm build          # 先 tsc 类型检查，再 vite build——类型错误会中断构建（package.json:9）
pnpm type-check     # tsc --noEmit
pnpm lint           # eslint --max-warnings 0，警告零容忍（package.json:10）
pnpm test           # vitest（watch 模式；CI 用 npx vitest run）
npx playwright test # E2E，需要先起 dev server（CLAUDE.md:8-18）
pnpm gen:api        # 由 ./openapi.json 生成 src/api/generated/api-types.ts（package.json:14）
```

环境变量：`VITE_API_BASE_URL` 可覆盖 API 基址（`src/api/request.ts:32`，会归一化并剥掉结尾的 `/api/v1`，见 `src/api/request.ts:26-29`）。

## Wiki 页面导航

- [系统架构](architecture.md) —— 整体架构图、核心模块职责与数据流
- [API 层与后端契约](api.md) —— REST 分层、响应信封/problem+json、401 刷新、契约类型生成
- [认证与 RBAC 权限](auth-and-rbac.md) —— 登录态、角色规范化、权限三防线、工作台调度
- [数据访问层](data-layer.md) —— Query + Zod + adapter 管道、错误呈现单层、状态边界
- [页面域与角色工作台](pages-and-domains.md) —— 各业务域页面、布局底盘、主题与 i18n
- [测试与工程化](engineering.md) —— 测试体系、质量门禁、构建拆包、文档地图

## 现状备注（诚实基线）

`docs/HONEST-BASELINE-2026-06-29.md` 以代码实测记录了当时的差距：工程地基健康（Zod/Query/217 个通过的单测），但部分页面后端返回硬编码 mock 或契约缺失，"前端跑在后端前面"。阅读本 wiki 时请以该基线与代码为准；`CLAUDE.md` 中"Ported debt"清单里的多项债务（拦截器内弹 toast、请求去重器、tokenRefreshManager、agent god-store 等）在当前代码中已还清或收敛（如 `src/utils/` 现仅存 cn/diff/storage/security/auth，`src/api/request.ts:1-11` 自述为"clean version"）。
