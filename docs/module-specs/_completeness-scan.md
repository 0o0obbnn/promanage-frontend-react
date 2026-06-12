# 跨模块功能完备性快扫(FE-BE 字段对齐 + 生命周期缺口)

## 📚 模块详设索引

本快扫为**总览**;每模块的**字段级详设**(8 节模板:评估结论/生命周期/数据字典 FE-BE 对齐/状态机/关联/缺口/目标+首期/旧版对照)见:

| 模块 | 评分 | 详设 |
|---|---|---|
| 变更管理 | 🟢 | [change-management.md](change-management.md) |
| 项目管理 | 🟢 | [project-management.md](project-management.md) |
| 任务管理 | 🟡 | [task-management.md](task-management.md) |
| 文档/知识库 | 🔴 | [document-management.md](document-management.md) |
| 测试管理 | 🔴 | [test-management.md](test-management.md) |
| 通知+收件箱+Feed | 🟡 | [notification-inbox-feed.md](notification-inbox-feed.md) |
| 工作台/仪表盘 | 🟡 | [workbench-dashboard.md](workbench-dashboard.md) |
| 认证/用户/权限/组织 | 🟡 | [auth-user-permission-org.md](auth-user-permission-org.md) |
| 搜索 | 🟡 | [search.md](search.md) |
| **关联链(横切)** | 🔴 | [_relations-and-traceability.md](_relations-and-traceability.md) |
| **后端对齐硬伤** | — | [../backend-alignment-issues.md](../backend-alignment-issues.md) |

---

> **方法**:前端 `src/types/*.ts`(真实类型)× 后端 `@TableName` 实体映射 × `V2.0.0__baseline.sql` 实建 33 表 × Controller 清单 × `api/modules/*`。**只读核验,带证据。**
> **一句话结论**:**功能设计不完善——但根因主要在数据地基**:后端正处 V1→V2 schema 迁移"半成品"态,多张实体表未在 V2 重建,且若干前端概念零后端支撑;叠加前后端字段/枚举漂移。结构是对的,地基没铺完。

---

## 0. 全局最大发现:后端 V1→V2 schema 迁移未完成(🔴 阻塞"完善")

V2 baseline 只建了 **33 张表**,但后端**实体(`@TableName`)期望的表**里,下列在 **V2 未重建**(仅存在于已归档 V1 迁移),意味着在全新 V2 库上这些实体/Controller **悬空**:

| 缺失的表(实体期望但 V2 未建) | 影响的功能 | Controller |
|---|---|---|
| `tb_document_comment` | 文档评论 | DocumentCommentController |
| `tb_document_folder` | 文档目录树 | (folder API) |
| `tb_document_relation` | **文档关联链** | DocumentRelationController |
| `tb_document_anchor` | 文档深度链接(锚点) | (anchor API) |
| `tb_document_edit_sessions` | 协同编辑会话 | DocumentEditSessionController |
| `tb_document_upload_sessions` | 断点续传 | UploadSessionController |
| `tb_folder_shares` | 文件夹精细共享 | FolderShareController |
| `tb_comment` / `tb_content_follow` | 通用评论 / 内容关注 | (feed/follow) |

**完全零后端(无实体、无表,仅前端 + Controller 壳):**

| 概念 | 前端 | 后端 |
|---|---|---|
| `Sprint` 敏捷迭代 | 有 `Sprint` 类型 + `getSprintList/createSprint` | 🔴 无实体、无表、无 Controller |
| `Bug` 缺陷 | 有完整 `Bug` 类型 + `getBugList`… | 🔴 无表、无实体,仅 `BugController` 壳 |
| `TestPlan` 测试计划 | 有完整 `TestPlan` 类型 | 🔴 无表、无实体,仅 `TestPlanController` 壳 |
| `tb_organization` 组织 | `organization_id` 遍布全表 | 🔴 V2 无 `tb_organization` 表(多租户根实体缺表) |
| `tb_tag` 标签 | `tags: string[]` | 🟠 无标签表,各表存 CSV |

> ⚠️ 需与后端确认:这是 V2 迁移**尚未完成**(表待补),还是 reset **回退**了 V1 能力。无论哪种,**当前 schema 撑不起前端已设计的:文档关联/锚点/目录/评论/协同、缺陷、测试计划、Sprint**。

---

## 1. 逐模块快扫

> 评分:🟢 较完备 / 🟡 部分 / 🔴 不完备。每行:前端实体 | 后端表(有✓/缺🔴) | 字段&枚举不一致 | 生命周期/关联缺口。

### 变更管理 🟢(最完备)
- 前端:ChangeRequest / ChangeImpact / ChangeApproval(+Status/Type/Priority 枚举)。
- 后端表:`tb_change_request`✓ `tb_change_request_approval`✓ `tb_change_request_impact`✓(**三表齐全**,契约 7/7)。
- 不一致:枚举 string(FE)↔ 可能 int(BE),需 adapter;影响分析字段(risks/rollbackPlan/testStrategy/impactModules)需逐字段对齐。
- 缺口:小。**适合做首期样板**(地基齐)。

### 项目管理 🟢
- 前端:Project / ProjectDetail / Member / Activity / Statistics(+4 枚举)。
- 后端表:`tb_project`✓ `tb_project_member`✓ `tb_project_activity`✓(Statistics 为派生)。
- 不一致:枚举 int/string;Portfolio 为聚合。
- 缺口:小。生命周期(建/归档/恢复)完整。

### 任务管理 🟡
- 前端:Task / SubTask / Comment / Attachment / Activity / **Sprint** / Stats / GanttTask。
- 后端表:`tb_task`✓ `tb_task_comment`✓ `tb_task_attachment`✓ `tb_task_activity`✓ `tb_task_dependency`✓ `tb_task_time_tracking`✓ `tb_task_check_item`✓(backing 很全)。
- 🔴 **Sprint 零后端**(无表无实体)→ 敏捷迭代不可落地。
- 🟠 概念错位:FE `SubTask` vs BE `tb_task_check_item`(子任务 ≠ 检查项,需拍板);BE 独立 `tb_task_time_tracking`(工时记录条目)FE 只用标量 estimatedHours/actualHours,未建模。
- 枚举 int/string。

### 文档/知识库 🔴
- 前端:Document / Version / Folder / Comment / Stats(+FileType/Status)。
- 后端表:`tb_document`✓ `tb_document_version`✓ `tb_document_attachment`✓;🔴 **目录/评论/关联/锚点/协同/续传/文件夹共享 在 V2 全部无表**(见 §0)。
- 影响:**文档侧关联链(relation)、深度链接(anchor)——产品核心差异化——当前无持久化**;目录树、评论也无表。
- 不一致:FE 有 reviewer/contentHash/previewUrl/isTemplate;字段较富但底层表缺。

### 通知 + 收件箱 + Feed 🟡
- 前端:Notification / Settings / Rule;Inbox(聚合);SubscriptionFeedItem。
- 后端表:`tb_notification`✓ `tb_notification_rules`✓ `tb_subscription`✓;`tb_content_follow`(实体,V2 待确认);Inbox/Dashboard/Workspace = 聚合(无自有表,合理)。
- 🟠 **通知 API 仅 2/7 实现**(规则引擎/摘要/批量 缺);Analytics 数据分析 0/4。
- 不一致:channels/trigger/types 结构需对齐。

### 我的工作台(Dashboard/Workspace) 🟡
- 前端:WorkspaceDashboard / Card / PendingActions / 7 个画像 Portfolio(ExecPortfolio/DevTaskFlow/…)。
- 后端:聚合型(靠 task/change/document/subscription/user_event),无自有表(合理)。
- 🟠 7 画像端点是否都实现需核(契约);卡片排序 saveCardOrder 需存用户偏好(`tb_user` 有 preferences?)。
- 设计提醒:落到"1 壳 + 画像 config + 权限过滤 widget"(D1)。

### 认证/用户/权限/组织 🟡
- 前端:global.ts(UserRole 等)。
- 后端表:`tb_user`✓ `tb_user_role`✓ `tb_role`✓ `tb_role_permission`✓ `tb_permission`✓ `tb_audit_log`✓ `tb_security_policy`✓。
- 🔴 **`tb_organization` 无表**(多租户根实体缺);🔴 **角色权威未规范化**(无生产种子 + `ROLE_*` 混乱重复,见方向评审 D1)。
- 🟠 SSO(SAML)/2FA 未实现(路线图)。

### 测试管理 🔴(详见 `test-management.md`)
- bug/plan/sprint 零后端;FE 丢 requirement_id/task_id 追溯;steps 结构化 vs text;status 混"用例态/执行结果";enum string vs int。

---

## 2. 完备性评分总览

| 模块 | 评分 | 关键短板 |
|---|---|---|
| 变更管理 | 🟢 | enum 对齐 |
| 项目管理 | 🟢 | enum 对齐 |
| 任务管理 | 🟡 | Sprint 无后端;子任务/工时 概念错位 |
| 通知/收件箱/Feed | 🟡 | 通知 API 2/7;Analytics 0/4 |
| 工作台 | 🟡 | 画像端点核实;config 化 |
| 认证/用户/权限/组织 | 🟡 | 组织无表;角色未规范化 |
| 文档/知识库 | 🔴 | 关联/锚点/目录/评论/协同 无表 |
| 测试管理 | 🔴 | 缺陷/计划/Sprint 无后端;追溯断;字段漂移 |

---

## 3. 硬伤清单

### 交后端(数据地基,阻塞前端"完善")
1. 🔴 完成 V1→V2 迁移,重建实体期望但缺失的表:文档 评论/目录/关联/锚点/编辑会话/续传/文件夹共享、通用评论/关注。
2. 🔴 决定并落地 **Bug / TestPlan / Sprint** 的实体+表(否则前端这三块删掉或停做)。
3. 🔴 `tb_organization` 多租户根表;**角色权威规范化**(生产种子 + 单一 roleCode 词汇)。
4. 🟠 标签是否实体化(`tb_tag`)或维持 CSV;补 Notification(规则/摘要)与 Analytics 端点;修 12 个契约不匹配。

### 前端(设计补全)
1. 🔴 测试用例补 `requirementId`/`taskId` 追溯;用例 status 拆"用例态"与"执行结果"。
2. 🟠 全模块枚举改字符串字面量联合 + 边界 adapter(int↔string),Zod 校验;tags/steps 结构与后端对齐。
3. 🟠 任务:明确 SubTask vs 检查项;工时记录建模。
4. 🟠 删幽灵概念或标 flag:Sprint/Bug/TestPlan/Analytics/协同编辑——在后端就绪前进 feature flag,不进生产导航。

---

## 4. 结论与建议

- **"功能设计是否完善":否。** 模块结构与方向是对的(变更/项目 backing 完整可做),但**数据地基未铺完**(后端 V2 迁移半成品 + 多处实体无表)+ **前后端字段/枚举/关联漂移**。
- **完善的前提是前后端一起收口**:前端再精致,也无法在缺表的后端上落地文档关联链、缺陷、测试计划、Sprint。
- **建议路径**:① 把本节"交后端硬伤清单"作为前后端对齐 issue 推进(尤其确认 V2 迁移状态);② 前端首期**只做 backing 完整的模块**(变更/项目/任务核心/文档核心),其余(测试缺陷/计划、Sprint、文档关联/协同、Analytics)**待后端表就绪**,先进 flag;③ 每个进入首期的模块,按 `test-management.md` 模板补一份字段级详设 + Zod/adapter 契约,`contract-diff` 守门。
