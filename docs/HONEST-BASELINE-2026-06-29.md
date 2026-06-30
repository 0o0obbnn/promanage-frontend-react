# ProManage 前端诚实现状基线(2026-06-29)

> **目的**:以**代码实测**为准,回答"项目到哪了、哪些是坑"。取代已失真的进度报告。
> **方法**:前端 `src/pages`+`api/modules` 代码量与端点 × 后端 `Controller` 是否存在 × V2 baseline 表是否建。不信任任何文档,只信实测。
> **图例**:✅ 就绪 / 🟡 部分(有缺口但可用)/ 🔴 缺失或假实现 / ⛔ 不可用

---

## 一、一句话结论

**工程地基健康(Zod/Query/217 测试),但产品层"虚实混杂":9 个核心页里只有 4 个真·可用,2 个后端返回硬编码 mock,3 个后端表/契约缺失。权限系统裸奔。** 项目不是做坏了,是**前端跑在后端前面 + 进度报告虚高**,导致"到哪了"无法回答。

---

## 二、客观质量基线(实测)

| 检查项 | 命令 | 结果 | 判定 |
|---|---|---|---|
| 类型 | `tsc --noEmit` | 0 错误 | ✅ |
| 测试 | `vitest run` | 29 文件 / **217 通过** | ✅ |
| Lint | `eslint --max-warnings 0` | ✅ **0 error**(止血阶段修复,原为 103 error) | ✅ |

> Lint 在止血阶段从 103 error 清零(禁 `any`/`as`/`!`,I/O 边界用带理由的 `eslint-disable-next-line`)。

---

## 三、9 核心页真实状态(前端体量 × 后端契约)

### 1. 项目管理 `/projects` — ✅ 可用
- **前端**:4772 行,功能完整(创建/编辑/详情/成员/归档)
- **后端**:✅ `tb_project`+`tb_project_member`+`tb_project_activity` 均在 V2;ProjectController 实在
- **缺口**:🟡 `ProjectResponse.status/priority` 是 `Integer`(绕过 `@JsonValue`);缺 `actual_start_date`/`is_public`/`allow_join` 列
- **裁定:可用**(契约治理阶段2处理 Integer→枚举)

### 2. 任务管理 `/tasks` — 🟡 部分(最接近就绪)
- **前端**:主页面 106 行,但 hooks/adapters/schema 齐全
- **后端**:✅ `tb_task`+`tb_task_activity`+`tb_task_check_item`+`tb_task_dependency`+`tb_task_time_tracking` 均在 V2;**`TaskResponse` 已用枚举类型(输出 string,契约最干净)**
- **缺口**:🟡 前端调 `/sprints`(无 SprintController、无 tb_sprint)、`/subtasks`(无 tb_sub_task);双进度冗余
- **裁定:核心可用,但 Sprint/SubTask 是无后端的死调用;契约最干净→阶段1首选**

### 3. 变更管理 `/changes` — 🟡 部分
- **前端**:1144 行,9 状态流转 + 影响分析
- **后端**:✅ `tb_change_request`+`tb_change_request_approval`+`tb_change_request_impact` 均在 V2;`ChangeRequestResponse.status` 是 String,但 `priority` 是 Integer
- **缺口**:🔴 **影响分析模型 FE≠BE**(产品核心差异化)
- **裁定:列表/流转可用,影响分析不可对接**

### 4. 文档中心 `/documents` — 🔴 后端大半缺失
- **前端**:3395 行,功能丰富(预览/批注/采纳/版本对比)
- **后端**:✅ `tb_document`+`tb_document_version`+`tb_document_attachment` 在 V2
- **缺口**:🔴 **缺表**:无 `tb_document_folder`(目录)、`tb_document_relation`(关联链)、`tb_document_anchor`(锚点)、`tb_document_edit_session`(协同)、`tb_document_upload_session`(续传);`DocumentResponse.priority` 是 Integer
- **裁定:预览/版本可用;批注/目录/关联/协同 = 假实现(后端无表)**

### 5. 测试管理 `/test` — 🔴 后端是 mock
- **前端**:**5429 行**(最大模块),21 个端点调用
- **后端**:✅ `tb_test_case`+`tb_test_execution` 在 V2;`TestCaseResponse` 已用枚举
- **缺口**:⚠️ **无 `tb_bug`**(BugController 422 行,返回**硬编码 mock 数据**);⚠️ **无 `tb_test_plan`**(TestPlanController 存在但无表/无 Repository);⚠️ 无 tb_test_module;`TestCaseResponse.severity` 是 Integer
- **裁定:用例/执行可用;缺陷/测试计划 = mock 演示,非生产可用**

### 6. 工作台 `/dashboard` — 🟡 前端重、契约杂
- **前端**:4597 行,**9 个手写工作台** + AI god-store
- **后端**:DashboardController 存在,7 个角色专属端点
- **缺口**:🔴 **AI 范围违规(D2)**:`useAgentStore.ts` **712 行拟真自主 Agent** 仍在,被 11 个文件引用(5 个 workbench + 6 个 AIDraftOverlay 组件)
- **裁定:角色视图可用,但夹带违规 AI**

### 7. 通知 `/notifications` — 🟡 最小可用
- **前端**:804 行
- **后端**:✅ `tb_notification`+`tb_notification_rules` 在 V2
- **缺口**:🟡 端点路径不匹配;规则引擎端点仅部分
- **裁定:列表/已读可用,规则引擎部分缺失**

### 8. 搜索 `/search` — 🟡 最小可用
- **前端**:376 行
- **后端**:SearchController 存在
- **缺口**:🟡 **DB 查询非 ES 全文**;suggestions 契约不匹配
- **裁定:基础检索可用,全文/高性能不可用**

### 9. Feed `/feed` — ⛔ 未实现
- **前端**:**无页面、无路由**
- **后端**:✅ workspace 的 `subscription-feed`/`activity-stream` 端点存在
- **裁定:文档列为核心页,但前端根本没做**

---

## 四、横向问题(影响全部页面)

### 🔴 权限系统裸奔
- 路由守卫 `RequireAuth` 只查 token;`RequirePermissions` 已实现但**未接线到路由**(死代码)
- 操作级(按钮)权限 **0 处实现**
- 18 个空壳菜单无页面(止血阶段已用临时 `enabled: false` 隐藏)
- `UserRole` 双重定义(`types/global.ts` enum vs `schemas/auth.ts` Zod)
- 无 feature flag 系统(止血阶段用临时 `enabled`,待阶段0 升级)

### 🔴 AI god-store 违规(D2)
- `useAgentStore.ts` 712 行,被 5 个 workbench + AIDraftOverlay 引用
- D2 已拍板"不移植",阶段0 隔离在 AI_DRAFT flag 后

### 🔴 后端契约不一致(1571 行 adapter 的根因)
- 同类字段 Response 类型四分五裂(TaskResponse 用枚举输出 string,ProjectResponse 用 Integer 输出 int)
- 详见治理设计 spec §2.1

---

## 五、真实完成度矩阵(给决策用)

| 模块 | 前端 | 后端表 | 后端Controller | 真实可用? |
|---|---|---|---|---|
| 项目 | ✅ | ✅ | ✅ | ✅ |
| 任务 | 🟡(主页面薄) | ✅ | 🟡(无Sprint) | 🟡 |
| 变更 | ✅ | ✅ | ✅ | 🟡(影响分析断) |
| 文档 | ✅ | 🔴(大半缺) | ✅ | 🔴 |
| 测试 | ✅ | 🔴(bug/plan mock) | ✅(mock) | 🔴 |
| 工作台 | ✅ | ✅ | ✅ | 🟡(夹带违规AI) |
| 通知 | ✅ | ✅ | ✅ | 🟡 |
| 搜索 | ✅ | ✅ | ✅ | 🟡 |
| Feed | ⛔ | ✅ | ✅ | ⛔ |

**真·可用:1 个(项目) | 基本可用:4 个 | 假实现/缺失:4 个**

---

## 六、"为什么越做越乱"的根因(诊断)

1. **没有单一事实源**:进度文档虚高,实测 1/9 真·可用
2. **前端跑在后端前面**:测试 5429 行前端 vs 后端是 mock;文档批注前端 vs 后端无表
3. **导航暴露未实现功能**:18 个 404 + Feed 无页面(止血阶段已临时隐藏)
4. **决策未落地**:D2(AI)拍板不移植,god-store 仍在;D3(范围)拍板进 flag,无 flag 系统
5. **契约不一致**:后端同类字段 Response 类型四分五裂,前端被迫写 1571 行 adapter

---

## 七、建议的收拾顺序(止血 → 地基 → 推进)

### 🚑 P0 止血(已完成)
1. ✅ **清退虚假导航**:18 空壳菜单用临时 flag 隐藏
2. ✅ **修 lint 103 error** → 恢复 `build`/门禁可信
3. (待) **隔离 AI god-store**(D2)——阶段0 Task 7

### 🧱 P1 地基(进行中)
4. **权限边界层**(阶段0):统一 UserRole + 激活路由守卫 + 操作级权限 + feature flag 系统
5. **契约规范化**(后端 blocker):详见治理设计 spec

### 🚀 P2 按契约就绪度推进
6. 只做"后端表+Controller 都真实"的模块(任务→项目→变更→文档→通知→搜索)
7. 测试:**待后端补表后再做**,当前标 flag 不进生产

---

## 八、附:实测命令(可复现)

```bash
# 类型 / 测试 / lint
npx tsc --noEmit
npx vitest run
npx eslint . --ext ts,tsx --max-warnings 0
# 前端体量
find src/pages/<mod> -name '*.tsx' | xargs wc -l
# 前端调用的端点
rg -o "/api/v1/[a-zA-Z0-9/_-]+" src/api/modules/<mod>.ts | sort -u
# 后端表(V2 baseline)
grep -oiE 'CREATE TABLE[^;]+public\.[a-z_]+' promanage-backend/promanage-service/src/main/resources/db/migration/V2.0.0__baseline.sql | grep -oiE 'public\.[a-z_]+'
# 后端 Controller
find promanage-backend -name '*Controller.java' -not -path '*/target/*'
# 后端 Response 字段类型(枚举 vs Integer)
grep -rnE "private \w+ (status|priority|severity|approvalStatus);" promanage-backend/promanage-api/src/main/java/com/promanage/api/dto/response/
```

---

## 九、阶段 0 完成记录

**契约优先治理 阶段 0(前端单边基础设施)已完成。** 所有改动前端单边,未依赖后端。

**交付物:**
- [x] **权限判定核心** `lib/permissions.ts`(`isSuperAdmin`/`hasAnyPermission`/`hasAllPermissions`/`can`,集中 SUPER_ADMIN 旁路 + 显式 AND/OR)
- [x] **声明式操作级权限组件** `<Can>`(`permission`/`anyOf`/`allOf`/`fallback`,走统一 `can`)
- [x] **feature flag 系统**(`config/features.ts` 19 个强类型 key + `useFeatureFlag` hook,fail-safe 默认关)
- [x] **统一 UserRole** 为单一 Zod 来源(删除 `types/global.ts` enum,改 re-export;`role.test.ts` 重写为测 Zod schema)
- [x] **激活路由守卫** `RequirePermissions` 接到全部业务路由(projects/tasks/test/documents/changes 按 `:view` 权限串 gating)
- [x] **菜单过滤收敛** 为统一 `can` + feature flag(临时 `enabled` 字段退役为 `featureFlag`)
- [x] **隔离 AI god-store** 在 `AI_DRAFT` flag 后(PM/Dev/QA/ProductManager 4 个 workbench 的 AIDraftOverlay/Button + agent 派生 UI;ExecWorkbench 删除未用 import;默认关,D2 合规)

**质量门禁:** tsc 0 errors / eslint 0 errors / vitest 248 passed(原 217 + 新增 31)

**6 个 commits:** `ac71d5d`(permissions 核心)→ `0156302`(<Can>)→ `3944ed0`(flag 系统)→ `454a617`(统一 UserRole)→ `7df90c5`(菜单收敛)→ `4dde918`(AI 隔离)。Task 5(路由守卫)发现在更早 commit 已完成。

**下一步:** 阶段 1(任务模块)—— Track A:待后端确认 `TaskResponse` 契约(已用枚举,几乎不用改)后,删 `task-adapter`、schema `union→string`;Track B:应用 `<Can>` 到任务写操作。

---

## 十、阶段 1 完成记录(任务模块)

**关键洞察:任务模块是"非对称契约"** —— 实测后端 `TaskQueryController.convertToTaskResponse:352-353` 用 `TaskStatus.getByCode(int)` 把 DB int 转枚举,`TaskResponse.status: TaskStatus` + `@JsonValue` → **API 出参纯 string**;但入参侧 `CreateTaskRequest.status: Integer` / `updateTaskStatus(@RequestParam Integer)` → **入参仍 int**。故 Track A 只删出参侧幽灵映射,**保留入参侧映射**。

**Track A(契约消债):**
- [x] schema `taskDtoSchema.status/priority`: `z.union([number,string])` → `z.enum([...])`(后端 TaskResponse 纯出 string)
- [x] `adaptBackendTask`: 删除 `STATUS_FROM_BACKEND`/`PRIORITY_FROM_BACKEND`/`asNumber` 幽灵映射(后端不发 int)
- [x] 保留 `normalizeTaskPayload`(入参侧后端仍收 int)
- [x] 修复 `updateTaskStatus` 入参 bug(前端原发 string,后端收 int → 潜在 400;现转 int 发送)

**Track B(操作级权限):**
- [x] TaskDetailDrawer 写操作(状态流转 select / 编辑描述 / 删子任务)套 `<Can>`(task:update/delete)
- [x] TaskListView 删除按钮套 `<Can>`(task:delete)
- [x] TaskKanbanView 拖拽状态流转用 `can()` 守卫(无 task:update 时禁用拖拽,而非只挡渲染)
- [x] 借鉴阶段 0 教训:`<Can>`/`can()` 包的是**写操作触发 UI + 交互**,非只渲染

**质量门禁:** tsc 0 / eslint 0 / vitest 全绿
**下一步:** 阶段 2(项目模块)—— 后端需先把 `ProjectResponse` 的 `Integer status/priority` 改枚举(C1),前端才能删 project-adapter。这是首个"需等后端"的模块。

---

## 十一、阶段 2 完成记录(项目模块)

**关键事实(实测):** 与任务模块(出参纯 string)不同,**项目模块后端出参仍是 Integer** —— `ProjectResponse.java:42,75` `private Integer status/priority`;`ProjectServiceImpl:565` `project.setStatus(dto.getStatus().getCode())` 把枚举转回 int 存 DB,Response 透传 int。故 `project-adapter.ts` 的 `mapStatusToDomain(number)` **不是幽灵债,当前必需**。

**Track A(契约消债)— 🔴 后端 blocker,本阶段未执行:**
需后端把 `ProjectResponse.status/priority: Integer → 枚举类型`(C1),对齐 `TaskQueryController.convertToTaskResponse` 模式(用 `getByCode(int)` 转)。完成后前端才能删 project-adapter + schema 收窄。已记入待办。

**Track B(操作级权限)— ✅ 完成,但有关键发现:**
- [x] `project/index.tsx` 新建项目按钮(2 处)套 `<Can permission="project:create">`(并修复 empty-state 用了未定义 `canCreate` 变量导致按钮永不显示的 bug)
- [x] **发现:项目归档/删除/成员管理已由 `canManage` 守卫**(基于角色 + owner:`isExecOrAdmin || PROJECT_MANAGER || project.ownerId === userInfo.id`)。`detail.tsx`、`ProjectMemberList`、`ProjectSettingsPanel` 的写操作已全部 gate。
- [x] **决策:保留 `canManage`,不转 `<Can>`** —— `canManage` 比 permission-only 更细(含 owner 检查);转 `<Can>` 会丢失 owner 语义,是功能倒退。统一化(融合 permission + owner)留作后续设计,不在本阶段强行。

**质量门禁:** tsc 0 / eslint 0 / vitest 全绿
**下一步:** 阶段 3(变更模块)Track B;或推动后端做 C1 解锁项目/变更/文档的 Track A。注:变更/文档模块同样需检查写操作是否已有 role-based 守卫(避免重复 gate)。
