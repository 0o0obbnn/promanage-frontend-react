# ProManage 前端功能设计(系统全景 + 模块设计)

> **目的**:用一份文档把"系统到底有哪些功能、每个模块具体怎么设计"讲清楚,消除"乱"的感觉。
> **权威依据**:后端《页面清单》(IA 权威)+ 主 PRD(功能意图)+ 真实 API 操作面(每模块实际能力)+ 已锁定决策(`REACT-REWRITE-SCOPE.md`)。
> **配套**:`PRODUCT-DIRECTION-REVIEW.md`(方向对不对)、`ARCHITECTURE-REVIEW.md`(怎么实现)、`REACT-REWRITE-SCOPE.md`(首期范围)。本文回答**做什么 / 每块长什么样**。
> **一句话定位**:研发项目协作的**统一可信源**——一个项目容器内,文档/任务/变更/测试**强关联**,变更能**启发式分析影响范围**,协作通过通知/收件箱触达,个人在工作台聚合执行。

---

## 一、系统全景(一页看懂)

**心智模型:1 条关联链 + 4 圈支撑。** 不要被旧版 16 个 view 域 + 11 个工作台吓到——系统本质就这些:

```
                    ┌──────────── Organization 组织(租户 / 权限域)────────────┐
                    └───────────────────────────┬───────────────────────────────┘
                                                 │ 1 : N
                                           ┌─────▼─────┐
                                           │  Project  │   ← 一切协作的容器
                                           └─────┬─────┘
        ┌───────────────┬───────────────────────┼───────────────────┬────────────────┐
        ▼               ▼                        ▼                   ▼                ▼
   Document         Task                  ChangeRequest          TestCase         Member
  +Version        +Sprint                 +ImpactAnalysis        +TestPlan        (项目角色)
  +Folder         +SubTask                (状态机/审批)          +Execution/Bug
        └───────────────┴──────────►【关联链】◄────────────────────┴────────────────┘
              文档 ↔ 任务 ↔ 变更 ↔ 测试 双向关联(产品真正的护城河 = 全局关联面板)

   ── 支撑圈 ──────────────────────────────────────────────────────────────────────
   ① 协作触达:Notification 通知 · Inbox 协作收件箱(待办/审批) · Feed 订阅动态
   ② 横向检索:Search(跨 项目/文档/任务/变更 全局搜索)
   ③ 个人聚合:Workbench/我的工作台(待我处理 / 我的关注 / 动态流,按画像呈现)
   ④ 平台支撑:认证 · 用户 · 组织/系统管理 · RBAC 权限 · 审计
```

**9 个功能域(= 系统的全部功能,来自后端权威页面清单):**

| # | 功能域 | 一句话职责 | 首期 |
|---|---|---|---|
| 1 | 认证与入门 | 登录/注册/找回/会话/组织创建 | ✅ |
| 2 | 我的工作台 | 个人执行枢纽:聚合待办/关注/动态,按画像呈现 | ✅ |
| 3 | 项目管理 | 协作容器:项目 + 成员 + 看板/列表/时间线/甘特 | ✅ |
| 4 | 任务管理 | 执行单元:任务/Sprint/子任务/状态流转 | ✅ |
| 5 | 文档/知识库 | 统一可信源:文档/版本/目录/预览/深度链接 | ✅(核心) |
| 6 | 变更管理 | 受控演进 + **启发式影响分析** + 审批 | ✅ |
| 7 | 测试管理 | 质量资产:用例/计划/执行/缺陷/复用 | ✅(核心) |
| 8 | 通知 + 收件箱 + Feed | 协作触达与待办/审批聚合 | ⚠️ 最小版 |
| 9 | 组织/系统管理 + 权限 | 多租户、RBAC、策略、审计 | ⚠️ 部分 |

> 旧版"乱"的来源:把 7-8 个**画像**各写了一个工作台(11 个,~6200 行),又造了一个 712 行假 AI Agent,还铺了一堆后端没有的页(404)。**功能本身不乱,是实现把它做乱了。**

---

## 二、信息架构 / 导航(IA)

侧边栏(按权限过滤,单一真源,从路由表派生):

```
工作台(我的工作)  ·  项目  ·  文档  ·  任务  ·  测试  ·  变更  ·  [系统管理(管理员)]
```

路由层级:全局页(`/login` `/register` `/forgot-password`)→ 受保护壳(chassis AppShell)→ 工作台 / 项目(`/projects/:id` 下挂 看板/列表/时间线/甘特/文档/任务/测试/变更)/ 各域详情页 / 管理台。**首期导航只放后端已支撑的页;Analytics/订阅/外部门户等不进导航(进 flag,不造 404)。**

---

## 三、功能模块设计(逐模块)

> 每模块格式:职责 → 核心实体/状态机 → 功能清单(✅已实现 / ⚠️部分 / ❌缺失→flag)→ 页面路由 → 关键操作(真实 API)→ 关联 → 首期范围 & 旧版对照。

### 1. 认证与入门
- **职责**:身份认证、会话生命周期、首登引导与建组织。
- **实体**:User、Session(JWT + Refresh Token)、Organization(注册即建/加入)。
- **功能清单**:登录 ✅ / 注册 ✅ / 忘记密码+重置 ✅ / 改密 ✅ / token 刷新 ✅ / 当前用户+权限拉取 ✅ / 欢迎页·建组织 ⚠️ / SSO(SAML)·2FA ❌→路线图。
- **页面**:`/login` `/register` `/forgot-password` `/reset-password` `/welcome` `/create-org`(前 3 首期必做)。
- **关键操作**(`auth.ts`):login register logout refreshToken getCurrentUser getUserPermissions sendResetCode resetPassword changePassword。
- **关联**:登录后拉 `getUserPermissions` → 喂给权限模型(§四);`getCurrentUser` → 决定默认工作台画像。
- **首期 & 旧版对照**:首期必须建对 token 刷新(收敛单 `refreshPromise`)、401 白名单。旧版拦截器弹 toast 的问题见架构评审。

### 2. 我的工作台(Dashboard / Workspace)
- **职责**:个人执行枢纽,聚合"待我处理/我的关注/最近/动态流",**按画像差异化**。
- **实体**:WorkbenchCard/Widget(可排序)、PendingAction、ActivityStream、SubscriptionFeed。
- **功能清单**:个性化卡片+排序 ✅(`saveCardOrder`)/ 待我处理(@我评论/待审批变更/分配任务)✅ / 最近文档 ✅ / 项目动态流 ✅ / 订阅 Feed ✅ / 收藏夹·最近访问 ⚠️。
- **页面**:`/workspace`(+ `/workspace/{tasks,documents,changes,notifications,favorites,recent,activity}`)。
- **关键操作**(`workspaceApi`):getDashboard getCard saveCardOrder getPendingAction getMyChangeRequest getRecentDocument getActivityStream getSubscriptionFeed。另有按画像的 `dashboard.ts`:getExecPortfolio / getDevTaskFlow / getPmFeedbackAggregate / getQaLab(+ 外部 getVendorScope/getAuditorTimeline/getCustomerHealth)。
- **关联**:聚合 任务/变更/文档/通知;是关联链的"个人入口"。
- **D1 落地**:**1 个 `<Workbench>` 壳 + 按画像 config(widgets)+ 权限过滤**;后端 7 个画像 portfolio 端点 = 各画像默认 widget 的数据源(内部画像首期,外部进 flag)。
- **首期 & 旧版对照**:旧版 11 个角色工作台手写 + 60-70% 重复——**首期就做成 config 驱动**,这是方向与架构的交汇点。

### 3. 项目管理
- **职责**:协作容器;承载文档/任务/变更/测试,提供多视图。
- **实体/状态**:Project(活跃 / 归档)、ProjectMember(项目角色)、ProjectStatistics、Portfolio(组合视图)。
- **功能清单**:项目 CRUD ✅ / 归档·恢复 ✅ / 成员管理 ✅(⚠️ 成员角色更新 PUT 后端缺)/ 统计 ✅ / 项目编码校验 ✅ / 组合视图 getProjectPortfolio ✅ / 看板·列表·时间线·甘特 视图 ⚠️(甘特依赖 dhtmlx-gantt,懒加载)。
- **页面**:`/projects`、`/projects/:id`(+ `/settings /members /stats` 与视图 `/kanban /list /timeline /gantt`)。
- **关键操作**(`project.ts`,15):getProjectList getProjectDetail createProject updateProject deleteProject archiveProject restoreProject getProjectMembers addProjectMember updateProjectMemberRole removeProjectMember getProjectStatistics checkProjectCode getProjectPortfolio。
- **关联**:`:id` 是文档/任务/变更/测试一切子页的上下文;成员角色 = 项目级权限来源。
- **首期**:契约齐(7/8),进首期;甘特/时间线可延后。

### 4. 任务管理
- **职责**:个人执行单元与排期。
- **实体/状态机**:Task(`TODO → IN_PROGRESS → DONE`,旁路 `BLOCKED`/`CANCELLED`;优先级、进度%)、Sprint、SubTask、Comment、Attachment、Activity。
- **功能清单**:任务 CRUD ✅ / 状态流转 ✅ / 分配 ✅ / 进度 ✅ / 批量删除 ✅ / Sprint CRUD+移入 ✅ / 子任务 CRUD+勾选 ✅ / 评论 ✅ / 附件 ✅ / 活动流 ✅ / 统计 ✅ / 复制 ✅ / 标签 ✅。
- **页面**:`/projects/:id/tasks`、`/tasks/:id`、`/tasks/new`、`/tasks/:id/edit`、`/tasks/:id/subtasks`;看板/甘特在项目视图下。
- **关键操作**(`task.ts`,33):getTaskList getTaskDetail createTask updateTask updateTaskStatus assignTask updateTaskProgress batchDeleteTasks {get,create,update,delete}Sprint moveTaskToSprint {get,create,update,delete,toggle}SubTask {get,add,delete}TaskComment {get,upload,delete}TaskAttachment getTaskActivities getTaskStats copyTask getTaskTags。
- **关联**:任务 ↔ 文档/变更/测试;"分配给我的任务"→ 工作台。
- **首期**:契约最齐(7/7)→ **建议作为第一个垂直切片样板**。旧版 `TaskDetailDrawer.vue` 1509 行 → React 拆为容器 + 子组件,逻辑入 hooks。

### 5. 文档 / 知识库
- **职责**:统一可信源——消除文档孤岛。
- **实体/状态**:Document、DocumentVersion(语义化版本)、Folder(多级树)、Comment、Tag、Anchor(深度链接)、Share(分享权限)。
- **功能清单**:文档 CRUD ✅ / 上传·下载 ✅ / 批量删 ✅ / 信息·标签编辑 ✅ / 目录树+文件夹 CRUD+移动 ✅ / 版本列表·上传·回滚·对比 ✅ / 评论 ✅ / 分享 ✅ / 复制 ✅ / 预览(文本类✅,二进制转换 ❌)/ 深度链接锚点(标题级✅,段落级 ❌)/ 富文本+Markdown 编辑 ✅(**只留一个编辑器**)/ 附件·关联端点 ❌→flag / 协同编辑 ❌→路线图。
- **页面**:`/projects/:id/documents`、`/documents/folders`、`/documents/:id`(+ `/history /compare /preview /share /comments`)、`/documents/search`。
- **关键操作**(`document.ts`,26):见列表(含 getDocumentVersions/uploadDocumentVersion/rollbackToVersion/diffDocumentVersions/getFolderTree/moveDocument/shareDocument/copyDocument…)。
- **关联**:文档 ↔ 任务/变更/测试 双向关联(产品护城河);全文搜索贯穿。
- **首期**:核心(CRUD/版本/预览/目录)进首期;**ES 全文、附件/关联端点、协同编辑 进 flag**。旧版 `Detail.vue`1146/`Editor.vue`764/`Diff.vue`559 → React 拆分。

### 6. 变更管理(核心差异化)
- **职责**:受控演进 + **启发式影响分析**(Track A)+ 电子审批。
- **实体/状态机**:ChangeRequest(`DRAFT → PENDING →(APPROVED → implement → complete)/ REJECTED → CLOSED`)、ImpactAnalysis(影响对象 / 命中依据 / 置信度 / 采纳·忽略)。
- **功能清单**:变更 CRUD ✅ / 状态流转(approve/implement/complete)✅ / 影响分析 impactAnalysis ✅(**确定性启发式,非 AI——符合 Track A**)/ 统计 ✅ / 变更历史时间线 ⚠️ / "我的变更"聚合 ✅(workspace)/ 多渠道通知 ⚠️。
- **页面**:`/projects/:id/changes`、`/changes/:id`、`/changes/new`、`/changes/:id/approve`、`/changes/:id/impact`。
- **关键操作**(`changeApi`):list detail create approve implement complete impactAnalysis statistics。
- **关联**:**影响分析就是关联链的引擎**——变更 → 自动推荐受影响的 任务/文档/测试(用户确认)。
- **首期**:契约齐(7/7)→ 进首期;影响分析 UI 严格 Track A(展示依据+置信度+可采纳/忽略)。旧版 `change/index.vue` 1333 行 → 拆分。

### 7. 测试管理
- **职责**:质量资产沉淀与复用(复用率目标 70%)。
- **实体/状态机**:TestCase(模块/标签/步骤+截图)、TestPlan、TestExecution(执行结果)、Bug(缺陷状态机)。
- **功能清单**:用例 CRUD ✅ / 批量删 ✅ / 复制·批量复制 ✅(=复用)/ 步骤截图 ✅ / 执行·批量执行 ✅ / 执行历史 ✅ / 测试计划 CRUD ✅ / 缺陷 CRUD+状态+评论 ✅ / 统计 ✅ / 导入导出 ✅ / 模块·标签 ✅ / 测试报告 ⚠️。
- **页面**:`/projects/:id/testcases`、`/testcases/:id`、`/testcases/:id/execute`、`/testplans`、`/testreports`、`/defects`。
- **关键操作**(`test.ts`,35):见用例/计划/执行/缺陷四组。
- **关联**:用例 ↔ 需求/任务/变更;缺陷 ↔ 任务。
- **首期**:核心(用例库/执行/缺陷)进首期。旧版 `test/bug.vue`1474、`TestCaseFormModal`1264 → 拆分。

### 8. 通知 + 协作收件箱 + Feed
- **职责**:把"需要你关注/处理的事"聚合并触达。
- **实体**:Notification(类型/已读/规则)、InboxItem(待办/审批/认领/转派/归档)、FeedItem/Subscription。
- **功能清单**:通知 列表/未读数/已读/批量/清理 ✅;通知设置 ✅,**通知规则引擎 ⚠️(后端仅 2/7)→flag**;收件箱 待办聚合/审批/拒绝/认领/转派/归档 ✅;Feed 订阅动态 ✅;WebSocket 实时推送 ✅(`/ws`)。
- **页面**:`/workspace/notifications`、收件箱(待办/审批)、`/feed`。
- **关键操作**:`notification.ts`(15)、`inbox.ts`(10:getInboxApprovals approveInboxItem rejectInboxItem reassignInboxItem…)、`feedApi.list`。
- **关联**:跨模块审批/待办的统一入口;WebSocket 推送 → 触发 Query 失效。
- **首期**:通知做**最小版**(列表/已读)+ 收件箱审批;规则引擎/摘要进 flag。旧版 notification store 600 行混 5 职责 → 拆 Query+WS hook+副作用 hook。

### 9. 组织 / 系统管理 + 权限模型
- **职责**:多租户、RBAC、策略、审计。
- **实体**:Organization、User、Role、Permission、Policy、AuditLog。
- **功能清单**:组织成员管理+状态 ✅ / 角色列表+权限分配 ✅ / 安全策略 CRUD ✅ / 审计日志 ✅ / 系统配置·通知模板·备份 ⚠️→后置 / SSO·2FA ❌→路线图。
- **页面**:`/organization/{settings,members,roles,stats,audit}`、`/admin/{system,users,roles,permissions,...}`。
- **关键操作**:`system.ts`(12)、`user.ts`(10)。
- **首期**:认证 + 边界角色 adapter + `useEffectiveRole` 必须首期建对;管理台(用户/角色/审计)按需进首期。详见 §四权限模型。

---

## 四、贯穿性设计(cross-cutting)

1. **关联链 / 全局关联面板**:在文档/任务/变更/测试详情页固定展示关联对象 + 一键跳转。这是产品差异化的"第一公民",不是附属功能。
2. **权限模型(两轴,D1)**:
   - **权限轴(RBAC,后端权威)**:Role + Permission 串 → 路由守卫 + widget 可见性的**唯一 gating 依据**。
   - **画像轴(Persona,派生)**:PM/Dev/QA/Exec → 只决定**默认工作台视图/默认布局**,不参与 gating。
   - **边界归一化 adapter**:脏 `roleCode`(后端未规范化,`ROLE_QA`/`ROLE_TESTER` 等重复)→ 干净 `UserRole` 字面量联合,Zod 校验;**禁 `substring`**。删幽灵角色 VIEWER/TESTER。
3. **搜索**:`search` + searchProjects/Documents/Tasks/Changes + 建议;首期基础检索,ES 全文进 flag。
4. **通知/实时**:WebSocket `/ws` 推送 → `invalidateQueries`/`setQueryData`,不在 store 里弹 toast。
5. **AI 辅助(Track A 口径)**:仅"启发式 + 人工确认"——展示依据/置信度,可编辑/采纳/忽略,高风险二次确认;**不做拟真自主 Agent**;Track B(LLM)仅留功能开关。
6. **批量操作 & 埋点**:批量多选 + 进度可视化 + 结果汇总;关键协作行为埋点(北极星=周活跃团队数)带 team/project/user/role/source_page。

---

## 五、角色(画像)× 模块 默认视图矩阵

> 权限由 RBAC 决定"能不能";画像决定"默认先看什么"。✦=主视图,○=常用,—=按需/受限。

| 画像 \ 模块 | 工作台 | 项目 | 任务 | 文档 | 变更 | 测试 | 收件箱 | 管理台 |
|---|---|---|---|---|---|---|---|---|
| 项目经理/产品 | ✦组合/风险 | ✦ | ○ | ○ | ✦审批 | ○ | ✦ | — |
| 开发 | ✦我的任务 | ○ | ✦ | ✦上下文 | ○影响 | — | ○ | — |
| 测试 | ✦质量台 | ○ | ○ | ○ | ○关联 | ✦ | ○ | — |
| 高层 | ✦组合只读 | ○只读 | — | — | ○ | — | — | — |
| 系统管理员 | ○ | ○ | — | — | — | — | ○ | ✦ |
| 外部(供应商/审计/客户) | 受限只读 | 受限 | — | 受限 | — | — | — | — |

> 外部角色进路线图(首期不做门户与隔离主题)。

---

## 六、首期范围(D3)与建造顺序

**首期 = 9 核心页中"契约就绪"的部分;缺失能力进 feature flag,不进生产导航。**

- **进首期(契约齐)**:任务、变更、项目;文档核心(CRUD/版本/预览/目录);测试核心(用例/执行/缺陷);工作台角色视图;通知最小版;搜索基础;Feed 基础。
- **进 flag / 路线图**:Analytics 数据分析、Subscriptions 订阅、ES 全文搜索、文档协同编辑/附件关联端点、通知规则引擎/摘要、外部角色门户、移动端/PWA、SSO/2FA。

**建造顺序**:① 地基(清 `request.ts` 搬运债、删 `requestDeduplication`、收敛 token 刷新、引 Zod、接 TanStack Query、ESLint 收紧)+ 边界角色 adapter/`useEffectiveRole` → ② **任务**(契约最齐,做垂直切片样板:`Zod schema → adapter → useTasksQuery/useMutation → 页面`)→ ③ 变更 → 项目 → ④ 文档/测试核心 → ⑤ 工作台角色视图(config 化)→ ⑥ 通知/搜索/Feed 最小版。

**每页"完成"标准**:服务端态走 TanStack Query;Zustand 不缓存服务端数据;无组件直连 `@/api`;`any`/`as` 不新增;关键纯逻辑(adapter/hooks)有测试;导航只含已就绪页。

---

> 跨团队前置(阻塞项):后端**角色权威规范化**(统一 `tb_role` 生产种子 + 单一 roleCode 词汇)、**契约对齐**(修 12 个不匹配端点,`contract-diff` 守门)、统一 AI 口径(`PRODUCT.md` 与"Track A"对齐)。
