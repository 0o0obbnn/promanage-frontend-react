# Promanage 前端架构评估与 React 重构改进指南

> **评估对象**：`promanage-frontend`(旧版，Vue 3 + ant-design-vue + Pinia + vue-router,`src` 约 **72,381** 行)
> **目标**:`promanage-frontend-react`(新版,React 19 + Radix/Tailwind + **TanStack Query** + Zustand + react-router,目前仅 `auth`/`dashboard`)
> **方法**:只读深度评审。3 路并行勘察(数据主干 / 路由·权限·布局·主题 / 组件·视图·质量),逐条带 `file:line` 证据。两份报告相互印证,可信度高。
> **证据说明(fail loud)**:评审期间多次遭遇模型分类器中断与子代理 429,"组件/视图/质量"那一路子代理在完成 59 次工具调用后 socket 断开未能交付独立报告;该部分结论由另两路报告 + 本人直接 `grep/wc` 证据补齐。所有 `file:line` 均经直接读取核验。下方标注 *(未全量枚举)* 的为受工具中断影响、未逐文件穷举的聚合计数。

---

## 一、总体结论

**Verdict: REQUEST CHANGES(重构前必须先纠偏)**

旧版并非"能用但丑",而是**两条它自己反复宣称的架构保证,在地基层就被破坏**:

1. **"无 `any`/`as`,响应 `unknown` + 类型守卫"是假的。** 全仓 **388 处 `any` 家族、122 处 `as <Type>` 断言、17 处 `@ts-ignore`、零个运行时类型守卫**;响应信封本身是 `ApiResponse<T = any>`(`src/types/global.ts:83`),`get<Task>(url)` 等价于 `as Task`,后端字段改名只会在运行时静默出错。
2. **"store 返回 `Result`、view 负责通知、底层不弹 toast"也是假的。** axios 拦截器对每个非 200/401/403/500 都直接 `showError`(`src/api/request.ts:115,173,200-209`),`notification` store 直接 `notificationMsg.info`(`notification.ts:229,436`),7 个 `useXxxView` composable 全部直接 `import 'ant-design-vue'`。`Result` 在错误路径上只是装饰。

叠加之上是大量**重复 / 死代码 / 过度设计**:8 个角色工作台 ~6,200 行、60–70% 结构重复;`PMWorkbench.vue`(1,428 行)是无人引用的"活死代码";导航有 **3 套互不兼容**的定义(2 套是死的);**31 个 `.vue` 直接 `import @/api`** 绕过整个 store 层;一个 728 行的 `agent.ts` 把一整套假 AI 演示塞进 Pinia store。

**好消息**:React 端已经做出几个正确的根因级选择——**TanStack Query(服务端状态)、Zustand(客户端状态)、Radix/Tailwind(无头 UI)、布局统一到 chassis**。这些天然消解了旧版一大半问题。本指南的作用,是确保重构**不要把旧版的坏设计原样搬过去**(目前 `request.ts` 已被逐行搬了过来,见第八节)。

---

## 二、最高杠杆改造:服务端状态全部交给 TanStack Query

这是单点收益最大的一件事,直接消灭旧版"数据主干"里最大的一类偶发复杂度。

**旧版现状**:Vue 端没有查询缓存,所以 **store 就是缓存**。每个领域 store 都缓存服务端列表/详情,并在每次写操作后**手工打补丁**:
- `task.ts:167,189,222,249,299`、`document.ts:107,186-187,218,278`、`project.ts:128-135,155,219`、`notification.ts:205-211,316-319,338,360-390` 等 **200+ 行**逐 store 重写的缓存一致性逻辑;
- 策略还不一致(`updateTask` 乐观打补丁、`createTask`/`batchDelete` 整表重拉);
- 自带一个**错误的"去重"工具** `requestDeduplication`(实为 last-wins 取消:并发相同 GET 会把先到的请求 abort 掉,导致先挂载的组件拿到 reject、渲染空白 —— `requestDeduplication.ts:20-45`);
- token 刷新有**两条冗余并发路径 + 一个订阅者悬挂竞态**(`tokenRefreshManager.ts:22-61` 与 `request.ts:149-159`)。

**React 做法**:
- 列表/详情 = `useQuery`,key 带参数;写操作 = `useMutation` + `invalidateQueries`(或 `setQueryData` 做乐观更新)。删除所有逐 store 的 list/pagination/手工 splice 代码。
- **删掉 `requestDeduplication`**:TanStack Query 原生按 `queryKey` 合并并发相同请求,这正是采用它的主因之一。
- token 刷新收敛为**单一** module-level `refreshPromise`,所有 401 `await` 它(丢掉手写 subscribe/notify 列表,约 15 行即可)。
- Zustand 只放**客户端状态**:选中项、视图模式、拖拽状态、未提交的筛选条件。

> 一句话:这一项就能消解下面数据主干里的 #数据缓存、#去重、#刷新、以及 notification/agent 两个巨型 store 的大半体量。

---

## 三、分层与数据主干(API / Store / Composable)

### [CRITICAL] TS 类型安全是"剧场":388 `any` / 122 `as` / 0 守卫
`src/api/request.ts:105`、`src/types/global.ts:83,103`、`project.ts:82,217,299-308`、`change.ts:67`
- 信封 `ApiResponse<T = any>` + `response.data as ApiResponse` → `data: any` 流入每个 `get<T>()`;存在 `as unknown as Project`(`project.ts:82`)这类双重断言。
- **React**:边界用 **Zod/valibot** 逐端点校验,`z.infer` 出类型;信封泛型默认 `unknown` 永不 `any`;解析放进 `queryFn`/`select`,缓存里的数据即已校验。ESLint 把 `no-explicit-any`、`consistent-type-assertions` 设为 **error**(旧版是把警告上限设到 620,别学)。

### [CRITICAL] 拦截器全局弹 toast,架空整个 `Result` 契约 + 错误双重处理
`src/api/request.ts:5,115,173,189,200-209,213,215`
- 同一个失败请求会弹两次(拦截器的"权限不足"/server message + view 的领域错误),且文案不同。
- **React**:错误展示只保留**一层**。TanStack Query 用全局 `QueryCache.onError`/`MutationCache.onError` 兜未预期错误,`meta:{ silent:true }` 可opt-out;预期内的领域错误交给组件。axios 层只把错误**规范化为 typed `ApiError` 抛出,绝不弹 toast**。

### [HIGH] GET "去重"实为 last-wins 取消(会丢数据)
`src/utils/requestDeduplication.ts:20-45` → 见第二节。**直接删除**。

### [HIGH] token 刷新双路径 + 订阅者悬挂竞态
`src/utils/tokenRefreshManager.ts:22-61`、`request.ts:149-159` → 见第二节。收敛为单一 `refreshPromise`。

### [HIGH] `agent.ts`:728 行假 AI 模拟引擎塞进 Pinia store
`src/stores/modules/agent.ts`(种子数据 56-70、`setTimeout` 编排的 CoT 动画 247-290/371-398、遍地 `cotTree.value[1]!` 非空断言、`(globalThis as any).process` 测试探测 531)
- 把演示脚本、两个 service 类、HIL 审批、周报起草、what-if 模拟全塞进一个 store。
- **React**:**不要**搬进 Zustand。演示如需保留,做成 feature-flag 后的 mock 模块,经同一查询层返回 fixture;真实 agent 状态用 TanStack Query(服务端)+ 一薄片 Zustand(开关/激活)。

### [HIGH] `notification.ts`:600 行混 5 种职责 + store 内直接弹 toast
`src/stores/modules/notification.ts:6,229,436`(toast)、75-126(WS)、47-70(轮询)、256-266(音频)、235-251(桌面通知)、310-419(CRUD)、490-548(规则)
- **React**:拆成 `useNotificationsQuery`/mutations(列表/未读数/规则,用 invalidation 取代手工 splice)+ 一个把 WS push 转成 `invalidateQueries`/`setQueryData` 的 hook + 音频/桌面通知副作用 hook + 仅组件层 toast。

### [HIGH] 31 个 `.vue` 直接 `import @/api`,绕过 store 层 ⚠️本次新证实
inbox/auth/admin(Roles/Policies/Users)/project/search/document(Editor/Diff)/各 workbench/test 弹窗/project 成员弹窗…(`grep` 命中 **31** 个 .vue)
- 文档宣称 API→Store→View,实际近 31 处 View 直连 API。分层名存实亡。
- **React**:统一为 组件 → `useXxxQuery/useXxxMutation`(hooks)→ api client。**禁止**组件/页面直接 import api 模块(用 ESLint `no-restricted-imports` 约束)。

### [MEDIUM] 服务端状态缓存在 store 并手工 write-through(整层) → 见第二节
### [MEDIUM] 后端↔前端字段/枚举映射散落在 api 模块和 store 两处
`api/modules/task.ts:19-57`(`STATUS_TO_BACKEND`、`tags→labels`、`parentId→parentTaskId`)与 `project.ts:299-308`(`stats.totalTasks ?? (stats as any).taskTotal`)
- **React**:每资源一个 adapter(wire DTO ⇄ domain model)用 Zod 校验,与 `queryFn` 同址;禁止 `as any` 探字段。

### [MEDIUM] 分页/查询状态有 3 种写法 + `useCrudStore` 抽象泄漏带 `any`
`useCrudStore.ts`(本应统一)vs `change.ts:20-23` 手写 vs `useChangeView.ts:31-35` 第三套;`useCrudStore.ts:47,73-74,75,120` 含 `as Ref<T[]>`/`(params as any)`。
- **React**:统一 TanStack Query + 一个 `usePaginatedQuery`(`keepPreviousData` + URL 同步参数),默认值只定义一次。

### [MEDIUM] composable 直接 `import 'ant-design-vue'`,架空 `@/services/notification` 解耦门面 ⚠️本次证实
7 个全中招:`useProjectView/useTaskView/useBugView/useNotificationView/useChangeView/useDocumentView/useTestCaseView`;`useDocumentView` 还有 7 个 `Modal.info('…待实现')` 死桩(252-321)。
- **React**:无 Ant;集中一个 `toast`/`useConfirm` 原语,ESLint 禁止它之外直接 import UI 库的命令式 API。删掉"待实现"桩。

### [GOOD / 保留] `code === 200` 成功判定已正确
`request.ts:107` 已无 `|| code === 0`(ce11c68 的误判已修)。**保留 `=== 200`**;只需把信封改 `ApiResponse<T = unknown>` 并 Zod 校验一次,让错误的 code 类型大声报错。

---

## 四、路由 / 权限 / 多角色 / 工作台 / 布局 / 主题

### [CRITICAL] 8 个角色工作台 ~6,200 行,60–70% 结构重复
`src/views/dashboard/components/*.vue`:Exec 616 · Dev 646 · **PMWorkbench 1428(死)** · ProductManager 1087 · QA 985 · ExtVendor 525 · ExtAuditor ~470 · ExtCustomer ~465
- 每个角色一个整页 SFC,重复实现:`loading` + `fetchX()` try/catch + header + grid + 卡片 + 各自 300–1000 行 scoped SCSS;Sortable 拖拽块在 Dev/PM/QA **逐字复制 3 次**;`@keyframes spin`/`loading-pulse`/skeleton 在 **6+** 文件重复声明。
- **React**:**一个 `<Workbench>` 壳**(header + grid + loading/empty/skeleton + 可选 DnD)+ **每角色一个 config 对象**(`{ widgets: WidgetSpec[] }`),每个 widget 是小型数据驱动组件。目标:1 壳 + ~20-30 小 widget。角色视觉差异走 token,不要 per-role CSS 分叉。

### [CRITICAL] `PMWorkbench.vue`(1428 行)是活死代码
路由把 `/dashboard/pm` 映射到 `ProductManagerWorkbench.vue`(`router/index.ts:82`);`PMWorkbench.vue` 是另一套**完整但无人引用**的 PM 看板(赛博风 vs ProductManager 的"luxe radar"风)。
- **React**:**不要移植 PMWorkbench**;迁移前在旧库先删,二选一定调。

### [CRITICAL] 导航有 3 套互不兼容定义(2 套死),权限词汇 3 套
`chassis/nav-items.ts` 的 `NAV_BY_ROLE`(**死**)· `config/menuConfig.ts` 的 `SYSTEM_MENU_CONFIG`(真正生效,按权限串过滤)· `AppShell.vue:82` 硬编码 `roleTabs`(第三套)。三者权限词汇还不一致(`project:read` vs 路由 `meta` 的 `project:read`+`project:view`…)。且多数 nav 指向**不存在的路由**(`/roadmap`、`/dashboard/agent`…)→ 落到 Placeholder/404。
- **React**:**唯一导航真源**,最好从路由表派生(`meta` 携带 `nav/roles/perms`);路由+导航+组件共用**同一套权限词汇**;只上线路由真实存在的 nav 项,"开发中"用 feature flag,别在 nav 里造假。

### [HIGH] 守卫单函数 110 行(auth+重试+权限+角色+重定向),权限是 OR 语义
`src/router/guards.ts:39-151`:混入 token 过期、localStorage 恢复、**模块级可变全局** `fetchUserInfoRetries` 计数器(自带"leaks retry counter"测试名)、`meta.permissions.some(...)`(**任一**命中即放行——需要 `['project:read','project:view']` 的路由只满足其一也过)、SUPER_ADMIN 旁路被**手工追加到每条路由的 roles**(`index.ts:76,86,96…`,~7 处,易漏)。
- **React**:拆成可组合守卫(`requireAuth`/`requirePermissions`/`requireRoles`)或 route-loader 链;每路由**显式声明 AND/ANY**;SUPER_ADMIN 旁路集中到**一个谓词**;全局计数器换成请求级状态。

### [HIGH] `agentStore.activeRole` 在工作台 `onMounted` 里手工同步——不一致且角色码错
Dev:79 / ProductManager:74 / QA:355 设置了,**Exec/ExtVendor/ExtAuditor/ExtCustomer 没设**(切过去 agent 面板停在上一个角色);ProductManager 却写成 `ROLE_PROJECT_MANAGER`(PM 与 Product-Manager 混淆泄漏到运行时);`ROLE_` 前缀在此被重新引入(user store 本已剥离)。
- **React**:`activeRole` 从 `effectiveRole` **单点派生**(放 shell/router),叶子组件绝不写;全程用去前缀的规范角色码。

### [HIGH] `UserRole` 枚举不自洽 + 权限词汇冗余
`src/types/global.ts:9-22`:`TESTER='QA'`(重复值,被 `eslint-disable`)、`VIEWER`/`PROJECT_MANAGER` 有枚举/ROLE_HOME 却无工作台/路由、`PRODUCT_MANAGER` 与 `PROJECT_MANAGER` 都映射 `/dashboard/pm`;`scope.ts:19` 用 `as UserRole` 掩盖"后端 roleCode 未必是合法枚举成员"。
- **React**:角色用**字符串字面量联合**(非 TS `enum`),只保留有 home+UI 的角色;删 `TESTER/VIEWER`/PM 重复;边界用 Zod 校验后端 roleCode。

### [MEDIUM] `data-theme`/`data-role` 多处竞写,大小写不一致
`App.vue:56-62`、`theme.ts:32/44/49`、`AppShell.vue:49-58` 三处写 `data-theme`;`AppShell` 自算 `resolvedTheme`(非 external 角色**强制 dark,无视用户 light 偏好**);`data-role` 被 `AppShell`(`developer`,小写连字符)和 `applyRoleTheme`(`DEVELOPER`,大写)分别写入 → CSS 选择器不可靠。
- **React**:**单一主题控制器**(一个 effect 写 `data-theme`+`data-role`),属性大小写规范化,所有来源同源。`next-themes` 已在依赖里——用它统一。

### [MEDIUM] 角色视觉身份被写成分叉 CSS 而非 token + `--surface-elevated` 在暗色下未定义
各 workbench `<style>` 里 `.gold-accent/.teal-accent/.purple-accent` + `.btn-luxe-gold/.btn-purple/...` 各自重造按钮;`--surface-elevated` 只在 `[data-theme='light'][data-role^='external-']` 定义,**默认暗色下未定义**,卡片回退到硬编码 `#131c2e` 或无背景(`variables.scss` 无 `:root` 定义)。
- **React**:角色强调色纯走 `data-role`→`--role-accent` token;一个 `<Button variant>` 读 token;为**每个主题**补全 surface 色阶;lint 未定义 CSS 变量;禁组件内硬编码 hex。

### [LOW] `scope.ts` 审计缓冲是 TODO 空桩;`exitPreview` 不记审计
`scope.ts:44-47,49-60`:`flushAudit` 只清空数组(`// TODO: POST /api/audit/batch`),200 条 FIFO 永不上送;`enterPreview` 记、`exitPreview` 不记。
- **React**:端点没好前别上这套脚手架;角色预览是"一个 ref + 一个 computed"的小事。`effectiveRole = previewRole ?? userRole` 这个**模式本身正确、轻量,保留**(做成 `useEffectiveRole()`)。

---

## 五、组件 / 视图 / TypeScript 纪律 / 技术债

### [HIGH] 巨型 SFC 泛滥(远超 800 行上限)
Top:`task/components/TaskDetailDrawer.vue` **1509** · `test/bug.vue` **1474** · `change/index.vue` **1333** · `test/components/TestCaseFormModal.vue` **1264** · `dashboard/components/AIDraftOverlay.vue` **1160** · `document/Detail.vue` **1146**;**14+ 个 SFC > 600 行**。文档说 `useDocumentView` 是"把重 SFC 脚本抽进 composable"的范式,但多数视图没遵守。
- **React**:容器/展示拆分;数据逻辑进 hooks(query/mutation);单文件目标 < 300–400 行;复杂表单用 React Hook Form + 子组件拆解。

### [MEDIUM] 组件目录分类碎片化(9 类,多类仅 1-2 文件)
`agent`(1)·`bento`(6)·`business`(10)·`chassis`(6)·`common`(5)·`document`(5)·`security`(2)·`ui`(**1**)·`workbench`(2)。`common`/`ui`/`business` 边界含糊;`ui` 仅 1 文件却与"基础组件层"语义重叠。而 `views/project` 有 **30** 文件(巨型域)。
- **React**:清晰三层——`components/ui`(无业务的基础件,Radix 封装)/ `components/<domain>`(业务件,按域)/ 页面内私有组件就近放页面目录。不要为 1 个组件单开顶层类目。

### [HIGH] TS 纪律:388 `any` / 122 `as` / 17 `@ts-ignore` / 4 `eslint-disable`,0 运行时守卫
全仓聚合(数据主干那路在 Bash 可用窗口内统计)。"无 any/无 as + unknown+守卫"的承诺与现实严重背离。
- **React**:见第三节 #CRITICAL TS;此处强调**CI 门槛**:`--max-warnings 0`(旧版 **620**,见下),`no-explicit-any`/`no-non-null-assertion`/`consistent-type-assertions` 全设 error。

### [MEDIUM] 质量门槛被人为放水
`package.json`:`lint:strict` = `eslint --max-warnings 620`(容忍 620 条警告);`vitest.config.ts` 覆盖率门槛 **40%**(全局规范是 80%)。`src` 内 **239** 处 `console.*`、**85** 处 `TODO/FIXME/待实现/待开发`。
- **React**:警告归零、覆盖率回到有意义的门槛(对纯逻辑/hooks/adapter 优先);`console.*` 用 logger 或 lint 禁止;CI 真正卡住而非放水。

### [MEDIUM] 重型依赖重叠 / 单点使用,必须懒加载
**两个富文本/Markdown 编辑器并存**:`tinymce`(1)+`md-editor-v3`(1);文档/导出重型库各只用 1-2 文件:`vue-pdf-embed`(2)、`docx-preview`(2)、`jspdf`(1)、`exceljs`(1)、`html2canvas`(1)、`dhtmlx-gantt`(1)、`echarts`(1)。
- **React**:**富文本只留一个**(React 端已选 `@uiw/react-md-editor`,别再引第二个);所有重型库一律 `lazy`/动态 `import()` + 路由级代码分割;gantt/echarts/pdf/excel 仅在用到的页面按需加载。

### [LOW] dev-only 演示视图随包发布
`src/views/dev/Tokens.vue`、`dev/ChassisPlayground.vue`(`views/test/*` 实为真实 QA 测试管理域,非调试页,勿误删)。
- **React**:dev 演示页用环境判断/路由懒加载隔离,生产不打包。

### [GOOD] 测试有基础但不足
67 个单元 `__tests__`、4 个 `src/tests`、8 个 e2e spec。基数尚可,但 40% 门槛 + 巨型 SFC 难测。
- **React**:借重构把"纯逻辑(adapter/hooks/工具)"测起来;组件用 Testing Library 测行为而非快照。

---

## 六、Top "不合理设计" 排行 + 决策表

**最该纠正的 10 个(按重构杠杆排序)**:
1. 服务端状态缓存在 store + 手工 splice/refetch(整层) → TanStack Query
2. TS 类型安全剧场(388 any / 0 守卫 / `any` 信封) → Zod 边界校验 + `any` 归零
3. 拦截器全局 toast 架空 `Result` + 双重错误 → 单一错误层(QueryCache.onError)
4. 8 工作台 6200 行 60-70% 重复 → 1 壳 + config 驱动 widgets
5. 导航 3 套(2 死)+ 权限词汇 3 套 → 单一导航真源 + 单一权限词汇(从路由派生)
6. 31 个 `.vue` 直连 `@/api` → 组件只用 hooks,ESLint 禁直 import api
7. `agent.ts` 728 行假 AI 进 store → mock 模块 + flag,真状态走 query
8. 守卫单体 110 行 + OR 权限 + 全局重试计数 → 可组合守卫 + 显式 AND/ANY
9. `UserRole` 枚举不自洽(重复值/幽灵角色/PM 二义) → 字面量联合 + Zod 校验
10. `requestDeduplication` 错误去重(会丢数据)+ 双 token 刷新路径 → 删除/收敛

**Keep(保留思想)/ Change(改造)/ Don't-Port(别移植)**:

| 旧版元素 | 决策 | 说明 |
|---|---|---|
| `code === 200` 成功判定 | **Keep** | 已正确,信封改 `unknown`+Zod |
| `Result<T,string>` 思想 | **Keep(仅领域预期错误)** | 前提:拦截器停止弹 toast |
| 每 controller 一个 api 模块 | **Keep** | 拆分合理 |
| `effectiveRole = previewRole ?? userRole` | **Keep** | 做成 `useEffectiveRole()`,去掉 `as` |
| 按 domain 分 store/hook | **Keep** | 但服务端态归 Query |
| chassis 布局(AppShell/RoleSidebar/TopBar) | **Change** | React 已统一到它;清理三套 nav |
| 角色主题 | **Change** | 纯 token 驱动(`data-role`→`--role-accent`),删 per-role CSS 分叉 |
| `useCrudStore`/分页三写法 | **Change** | 统一 `usePaginatedQuery` |
| `requestDeduplication` | **Don't-Port** | Query 原生合并 |
| 双 token 刷新路径 | **Don't-Port** | 收敛单 `refreshPromise` |
| `agent.ts` 巨型 store | **Don't-Port** | mock 模块 + flag |
| `PMWorkbench.vue` | **Don't-Port** | 活死代码,二选一 |
| `nav-items.ts`/`roleTabs` | **Don't-Port** | 死代码 |
| `VIEWER`/`TESTER` 枚举别名 | **Don't-Port** | 幽灵角色 |
| `scope.ts` 审计缓冲 | **Don't-Port** | 无端点的空脚手架 |
| 拦截器 `showError` | **Don't-Port** | 见第八节,React 已带入,需移除 |
| 富文本双编辑器 | **Don't-Port** | 只留 `@uiw/react-md-editor` |

---

## 七、React 重构改进路线图(分阶段)

> 原则:**先立地基(数据层 + 类型边界 + 错误/权限语义),再铺页面**。趁页面少(仅 auth/dashboard)纠正,成本最低。

**Phase 0 — 立规与地基(重构卫生)**
- 写本仓的 `CLAUDE.md`/设计宪章(目前 README 仍是 Vite 模板);确立分层、命名、禁项。
- ESLint:`no-explicit-any`/`consistent-type-assertions`/`no-non-null-assertion` = error,`--max-warnings 0`,`no-restricted-imports` 禁组件直 import api。
- 清理 `src/api/request.ts` 的搬运债(见第八节):拦截器不再 `showError`、删 `requestDeduplication`、收敛 token 刷新。
- 修 `DefaultLayout.tsx` 的遗留(删 58-75 的 AI 思考注释、修 line 82 无效类型)。

**Phase 1 — 数据/类型边界**
- 每资源:Zod schema → `z.infer` 类型 → adapter(wire⇄domain)→ `queryFn`。信封 `ApiResponse<T=unknown>` 校验一次。
- 错误层单一化:`QueryCache.onError`/`MutationCache.onError` + `meta.silent`;axios 只抛 typed `ApiError`。
- `useXxxQuery`/`useXxxMutation` hooks 取代旧 store 的服务端态;Zustand 仅客户端态。

**Phase 2 — 权限 / 路由 / 角色**
- 单一 `Permission` 联合 + 单一角色字面量联合;`roleCode` 边界 Zod 校验。
- 可组合守卫(`requireAuth/requirePermissions/requireRoles`),显式 AND/ANY,SUPER_ADMIN 单谓词。
- 导航从路由表派生(单一真源);`useEffectiveRole()`;`activeRole` 单点派生。

**Phase 3 — 工作台 / 布局 / 主题**
- `<Workbench>` 壳 + per-role config(widgets);widget 数据驱动小组件。
- 主题:`next-themes` 单控制器写 `data-theme`+`data-role`;角色色走 token;补全各主题 surface 色阶。

**Phase 4 — 页面与重型特性**
- 按域迁移页面,容器/展示拆分,SFC→小组件(目标 <300-400 行)。
- 重型库(gantt/echarts/pdf/excel/富文本)一律动态 import + 路由级分割;富文本只留一个。
- 覆盖率门槛回升,优先测 adapter/hooks/工具纯逻辑。

---

## 八、React 现有代码:骨架已搬入,坏设计也一并带进来了(已核实)

⚠️ **更正**:重构并非"仅 auth/dashboard"——routes 只接了 auth/dashboard 两条,但**整套骨架已搬入**:14 个 `api/modules`、6 个 Zustand store、`utils`、`services`、`config/menuConfig`、`types/result`、11 个工作台。随之把旧版几个最该丢弃的设计也搬了进来(本次逐一核实 LOC):

- **`src/stores/useAgentStore.ts`(712 行)**:旧版 728 行假 AI 模拟 god-store 近乎逐行搬入。→ 别在其上加功能(见第三节)。
- **`src/utils/requestDeduplication.ts`(85 行)**:错误的"去重"(实为 last-wins 取消,会丢数据)已搬入。→ 删除,用 Query 原生合并。
- **`src/utils/tokenRefreshManager.ts`(95 行)**:双路径刷新 + 悬挂竞态已搬入。→ 收敛单 `refreshPromise`。
- **`src/api/request.ts`**:仍在拦截器 `showError`(逐行搬运)。→ 只抛 typed `ApiError`,toast 交单一错误层。
- **两个通知服务**:`services/notification.ts`(64)+ `services/notificationService.ts`(118)职责重叠。→ 合一(用 `sonner`)。
- **11 个工作台(~3,500 行)**:含死代码 `PMWorkbench.tsx`(642)与幽灵角色 `ViewerWorkbench.tsx`(47)。→ config 化为 1 壳 + widgets;删死代码/幽灵角色。
- **TanStack Query 零调用**(全仓 `useQuery`/`useMutation` 命中 **0**)、**Zod 未安装**:两个最高杠杆模式都"搭好台没唱戏",数据层仍是旧的 store-as-cache(只是搬到了 Zustand)。→ 随域逐步采用。
- **`src/layouts/DefaultLayout.tsx:58-75`** 提交了一整段 AI"边想边写"注释;**line 82** `typeof useAuthStore.getState.prototype.userInfo` 是无效类型表达式。→ 删注释、修类型。
- `App.tsx` 全局 `retry:false`/`refetchOnWindowFocus:false` 合理;后续把错误层接到 `QueryCache.onError`。

**已改善的部分**:`any`=8 / `as`=35(远好于旧版 388/122)、真实的 `hooks/useEffectiveRole.ts`、`AIDraftOverlay` 已拆成 5 个文件、布局已统一到 chassis、`tsconfig.app.json` 已 `strict`+`noUncheckedIndexedAccess`。

> **设计宪章已补**:见本仓根目录 `CLAUDE.md`(分层、数据/错误规则、角色权限、工作台/主题、组件组织、"已搬入待清理债"清单、质量门槛)。

---

## 附录:量化指标

| 指标 | 值 |
|---|---|
| 旧版 `src` 总行数 | ~72,381 |
| `any` 家族 / `as` 断言 / `@ts-ignore` / `eslint-disable` | 388 / 122 / 17 / 4 |
| 运行时类型守卫 | 0 |
| ESLint 容忍警告上限 | 620 |
| 覆盖率门槛 | 40%(规范 80%) |
| `console.*`(src) | 239 |
| `TODO/FIXME/待实现`(src) | 85 |
| 8 工作台总行数 / 估计重复 | ~6,200 / 60-70% |
| 活死代码 `PMWorkbench.vue` | 1,428 行 |
| 导航定义套数 / 权限词汇套数 | 3(2 死)/ 3 |
| `.vue` 直连 `@/api` | 31 |
| 直接 import `ant-design-vue` 的 composable | 7/7 |
| >600 行 SFC | 14+(6 个 >1100) |
| 富文本/Markdown 编辑器 | 2(tinymce + md-editor-v3) |
| 单元/集成测试文件 / e2e spec | 67+4 / 8 |

> *(未全量枚举)*:`any/as` 等聚合计数取自 Bash 可用窗口;个别跨文件穷举(每个直连 api 的具体调用点)受工具中断未逐一展开,但分层泄漏的规模(31 个 .vue)与 7/7 composable 已足以定性。
