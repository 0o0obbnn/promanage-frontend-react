# 测试管理 — 详细设计与完备性评估（详设样板）

> **本文作用**:把"测试管理"从 `FUNCTIONAL-DESIGN.md` 的**模块级**下沉到**字段级 + 生命周期级**,回答"是否覆盖测试全生命周期 / 是否具体到用例字段"。同时作为**其它 8 个模块详设的模板**。
> **证据**:前端 `src/types/test.ts`(真实接口)、后端 `V2.0.0__baseline.sql` `tb_test_case`/`tb_test_execution`(真实列)、`api/modules/test.ts`(35 操作)、`BugController.java`。
> **一句话结论**:**不完善**。生命周期"看起来全、实际是断的",且前后端字段大面积不一致、前端还丢掉了后端已支持的关键追溯字段。

---

## 评估结论(先行)

| 维度 | 结论 |
|---|---|
| 生命周期覆盖 | ⚠️ 表面覆盖计划→设计→执行→缺陷→统计,但**测试计划、缺陷在后端无表**(BugController 存在却无 `tb_bug`),回归/覆盖率/报告/环境管理 缺失或仅是标签 |
| 字段级具体度 | ✅ 前端有详细字段定义;❌ 但与后端**不一致**,且**丢失**后端已有的 `requirement_id`/`task_id`/`reviewer_id`/`estimated_time` 等 |
| 关联链(追溯) | ❌ 后端 `tb_test_case` 有 `requirement_id`+`task_id`,前端 `TestCase` 却**没有这两个字段** → 用例-需求-任务追溯断裂 |
| FE-BE 契约 | ❌ steps(结构化 vs text)、状态/优先级(string vs int)、module(实体 vs 文本)、tags(数组 vs CSV)全不匹配 |

---

## 一、测试全生命周期覆盖度

专业 QA 生命周期 8 阶段 × 现状:

| 阶段 | 应有能力 | 现状 | 缺口 |
|---|---|---|---|
| 1 测试规划 | 测试计划/范围/排期/负责人/成员 | 前端有 `TestPlan`,api 有 `createTestPlan`… | 🔴 **后端无 `tb_test_plan` 表** → 计划无法持久化 |
| 2 用例设计 | 用例 + 结构化步骤 + 前置 + 数据 + 类型/优先级 + 模块 | 前端 `TestCase`/`TestStep` 较全;后端有列 | ⚠️ 步骤前端结构化、后端是 `text`;module 后端自由文本 |
| 3 用例评审 | 评审人 + 评审状态(草稿→评审→就绪) | 后端有 `reviewer_id` 字段 | 🟠 前端 `TestCaseStatus` 无 REVIEW 态、无 reviewer 字段 → 评审流缺失 |
| 4 测试执行 | 执行记录 + 逐步结果 + 环境 + 耗时 + 截图 | 前端 `TestExecution` 较全;后端 `tb_test_execution` 有 | ⚠️ 逐步结果(step result)后端无结构化存储;批量执行 |
| 5 缺陷管理 | 缺陷 + 严重度 + 状态机 + 复现步骤 + 状态历史 + 评论 | 前端 `Bug` 很全;api 有 `createBug`…;`BugController` 存在 | 🔴 **后端无 `tb_bug` 表** → 缺陷无法持久化(Controller 悬空) |
| 6 回归测试 | 回归套件/基线/选择性回归 | 仅有 `REGRESSION` 这个**类型标签** | 🟠 无回归套件/基线实体 |
| 7 报告与度量 | 测试报告(可导出)+ 通过率/趋势/缺陷分布 | 前端 `TestStatistics` 有统计;页面 `/testreports` | 🟠 无 `TestReport` 实体(只有即时统计,无报告产物/导出) |
| 8 需求追溯/覆盖率 | 需求↔用例↔缺陷 追溯矩阵 + 覆盖率 | 后端 `tb_test_case` 有 `requirement_id`/`task_id` | 🔴 前端 `TestCase` **未建模这两个字段** → 追溯矩阵/覆盖率无法实现 |

> 结论:生命周期**设计意图覆盖了大部分**,但**数据层断在两处(计划、缺陷无表)**,**追溯断在前端(丢字段)**,**回归/报告/覆盖率/环境**仅停留在标签或缺失。

---

## 二、核心实体数据字典 + 前后端字段对齐

### TestCase(用例)— 前端类型 vs 后端 `tb_test_case`

| 语义 | 前端 `TestCase` | 后端列 | 对齐情况 |
|---|---|---|---|
| 标题/描述/前置/测试数据 | title/description/preconditions/testData | title/description/preconditions/test_data | ✅ |
| 类型 | type: `TestCaseType` 枚举(8 种) | type varchar | ✅(值需对齐) |
| 状态 | status: 字符串枚举(DRAFT/READY/PASSED…) | status **integer** | 🟠 string↔int 映射 |
| 优先级 | priority: 字符串枚举 | priority **integer** | 🟠 string↔int 映射 |
| 步骤 | **结构化** `TestStep[]`(步骤号/描述/预期/实际/状态/截图) | `steps` **text** + `expected_result` text + `actual_result` text | 🔴 结构 vs 纯文本;逐步截图无处存 |
| 模块 | moduleId + moduleName(**实体**) | `module` varchar(**自由文本**) | 🟠 实体 vs 文本;`getTestModules` 无对应表 |
| 标签 | tags: **string[]** | `tags` varchar(500)(**CSV**) | 🟠 数组 vs CSV |
| **需求追溯** | ❌ 无 | **`requirement_id`** bigint | 🔴 前端丢失 |
| **任务追溯** | ❌ 无 | **`task_id`** bigint | 🔴 前端丢失 |
| **评审人** | ❌ 无 | **`reviewer_id`** bigint | 🟠 前端丢失 |
| 工时 | ❌ 无 | `estimated_time`/`actual_time` | 🟠 前端丢失 |
| 版本 | ❌ 无 | `version_number` | 🟠 前端丢失(用例版本化) |
| 执行聚合 | executionCount/passed/failed/lastExecutionTime | `last_executed_at`/`last_executed_by_id`(计数需聚合) | ⚠️ 计数非列,需后端聚合 |
| 关联缺陷 | linkedBugs: number[] | (无 bug 表) | 🔴 无后端支撑 |
| 负责人/作者 | assignee/author | assignee_id/creator_id | ✅ |

### TestExecution(执行)— vs 后端 `tb_test_execution`
- 对齐:test_case_id、executor_id、result(int↔string)、actual_result、execution_time、execution_environment、notes、attachments。
- 🔴 缺口:前端 `steps[]`(逐步结果)后端**无结构化列**(只有整体 actual_result);`testPlanId` 后端无计划表可关联;`bugIds` 无 bug 表。

### TestPlan(计划)— 🔴 后端无 `tb_test_plan` 表
前端定义完整(name/dates/status/testCaseIds/各类计数/progress/owner/members),**后端无持久化** → 该功能当前不可真实落地。

### Bug(缺陷)— 🔴 后端无 `tb_bug` 表(但有 `BugController`)
前端定义很全(severity/priority/status 机/复现步骤/期望-实际/状态历史/评论/linkedTestCases),**后端无表** → 缺陷管理悬空。

---

## 三、状态机(需各端一致 + Zod 校验)

- **TestCase.status**:前端 `DRAFT/READY/IN_PROGRESS/PASSED/FAILED/BLOCKED/SKIPPED`;后端 integer。**建议**:用例"生命状态"(DRAFT→REVIEW→READY→DEPRECATED)与"最近执行结果"(PASSED/FAILED/…)**分成两个字段**——当前把"用例状态"和"执行结果"混在一个 status 里,是设计缺陷。
- **Bug.status**:`OPEN→IN_PROGRESS→RESOLVED→CLOSED`,可 `REOPENED`(合理,但无后端表)。
- **TestPlan.status**:`planning/in_progress/completed/cancelled`(无后端表)。
- **Execution.result**:`PASSED/FAILED/BLOCKED/SKIPPED`。

---

## 四、关键缺口与风险(按严重度)

1. 🔴 **测试计划、缺陷后端无表**(`BugController` 悬空)——计划/缺陷是测试生命周期的两大支柱,当前不可持久化。**须后端补 `tb_test_plan`/`tb_bug`,否则前端这两块是空中楼阁。**
2. 🔴 **追溯链在前端断裂**:后端 `tb_test_case` 已有 `requirement_id`/`task_id`,前端类型却没有 → 无法实现"用例↔需求↔任务↔缺陷"追溯矩阵与覆盖率(而这正是产品"关联链"护城河在测试侧的体现)。
3. 🔴 **结构化步骤 vs 纯文本**:前端 `TestStep[]` 与后端 `steps text` 不匹配,逐步结果/逐步截图无处落 → 需求层面就要拍板:步骤到底结构化到什么程度。
4. 🟠 **枚举编码不一致**(string vs integer):状态/优先级/严重度——必须在边界 adapter + Zod 统一,否则就是 Vue 时代 `as any` 字段探测的老病。
5. 🟠 **用例 status 混淆了"用例状态"与"执行结果"** → 拆成两字段。
6. 🟠 **缺失实体**:回归套件/基线、测试报告(可导出产物)、测试模块(moduleId 实体)、测试环境(管理实体)、覆盖率视图。
7. 🟠 **评审流/工时/用例版本**:后端有字段,前端未用。

---

## 五、目标设计(完善后的测试管理应具备)

- 实体:TestModule(实体化)、TestCase(+requirement/task 追溯 + reviewer + version + 用例状态/执行结果分离)、TestStep(结构化 + 逐步截图)、TestPlan、TestRun/Cycle(一次计划执行 = 一组 execution)、TestExecution(逐步结果)、Bug(+状态历史)、RegressionSuite、TestReport、CoverageView。
- 追溯矩阵:需求/任务 → 用例 → 执行 → 缺陷 的双向可视化(复用"关联链/全局关联面板")。
- 度量:通过率/缺陷密度/缺陷分布/覆盖率/MTTR,带时间范围与钻取。
- 前后端契约:每实体一份 Zod schema + adapter(枚举 string↔int、tags、steps),`contract-diff` 守门。

---

## 六、对其它模块的启示(每个模块的"详设"都应包含这 6 块)

1. **生命周期覆盖表**(该领域的标准阶段 × 现状 × 缺口)
2. **核心实体数据字典 + 前后端字段对齐表**(字段级,标 ✅/🟠/🔴)
3. **状态机**(各端一致,Zod 校验)
4. **关联/追溯**(与"关联链"如何挂接)
5. **缺口与风险**(按严重度,标 FE/BE/契约)
6. **目标设计 + 首期取舍**

> 强烈预期:**其它模块(文档/变更/任务/通知…)也存在同类 FE-BE 字段漂移与生命周期空洞**,因为前端 `types/*` 是独立于后端 V2 schema 演进的。要回答"功能设计是否完善",需要对 9 个模块各做一遍本文这样的详设核验——这是把"模块级蓝图"升级为"可施工详设"的必要一步。
