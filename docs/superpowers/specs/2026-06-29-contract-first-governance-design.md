# ProManage 契约优先治理设计(权限 + 数据契约统一治理)

> **一句话**:前端两块核心债——权限裸奔 + 1571 行 adapter 转换——是同一个根因的不同症状:**后端 API 契约未规范化,前端在前端单边兜底,越兜越乱**。本方案以"契约优先"为主线,后端规范化契约为 P0 前置,前端两个 track(消债 + 权限)按模块渐进落地。
> **状态**:设计稿 / 2026-06-29。所有结论基于代码实测,非文档推断。

---

## 第一节 / 治理目标与决策记录

### 1.1 诊断:两个症状,一个根因

| 症状 | 表现 | 根因 |
|---|---|---|
| **权限裸奔** | 路由守卫只查 token、操作级 0 实现、18 个 404、UserRole 双重定义 | 后端角色权威未规范化(无生产 `tb_role` 种子、`ROLE_*` 码混乱)→ 前端无权威权限串可消费 |
| **1571 行 adapter 转换** | 8 个 adapter、枚举 int↔string、snake↔camel、字段漂移 `??` 兜底 | 后端契约不一致(同类字段 Response 类型四分五裂)→ 前端被迫转换 + 静默兜底 |

**共同根因:后端 API 契约(角色权威 + 数据形态)未规范化,前端在前端单边兜底,越兜越乱。**

### 1.2 治理原则(贯穿全方案)

1. **契约优先,后端权威**:权限串、角色码、枚举值、字段名,皆以后端契约为唯一权威,前端只消费、不发明、不静默兜底。
2. **fail-loud,不吞问题**:契约漂移在运行时报错,而非 `??` 静默吞掉——让不一致立刻可见,倒逼后端修。
3. **渐进、可回滚**:按模块分批,每模块"后端改契约 + 前端消 adapter + 联调验证"为一个可交付单元,feature flag 守门,可回滚。

### 1.3 已拍板的 4 项决策

| # | 决策 | 选择 | 依据 |
|---|---|---|---|
| **C1** | 枚举契约形态 | **全字符串枚举**(`"TODO"` not `0`)。DB 可保留 int,API 层字符串(Java enum + Jackson `@JsonValue`)。 | 自解释、前向兼容、前端 int↔string 映射债归零;现代 REST 通例 |
| **C2** | JSON 命名风格 | **camelCase**(`createdAt`/`testCaseId`)。Spring Boot 默认,清除散落的 `@JsonProperty("snake")` 注解。 | 前端零转换,snake↔camel 转换债归零 |
| **C3** | 字段名一致性 | **同实体跨端点同字段名**(消除 `dto.title ?? dto.name`、`dto.parentTaskId ?? dto.parentId` 漂移) | 字段漂移 `??` 兜底债归零;漂移即后端 bug |
| **C4** | 推进策略 | **按模块渐进**,每模块一个可交付单元,可独立验证、可回滚 | 风险分散、与后端就绪度对齐、进度可见 |

### 1.4 协作前提

- **同一人/小团队做前后端**:能直接推动后端,后端规范化是 backlog 一部分。→ 后端是核心执行方。

---

## 第二节 / 后端契约规范化——基于实测的事实地基

### 2.1 关键实测:后端同类字段 Response 类型四分五裂

逐个 Response 类实测(决定前端**真实收到**的数据形态):

| Response 类 | status | priority | severity |
|---|---|---|---|
| `TaskResponse` | `TaskStatus`(枚举)→ string | `Priority`(枚举)→ string | — |
| `TestCaseResponse` | `TestCaseStatus`(枚举)→ string | `Priority`(枚举)→ string | `Integer` → int |
| `ChangeRequestResponse` | `String` → string | `Integer` → int | — |
| `DocumentResponse` | `String` → string | `Integer` → int | — |
| `ProjectResponse` | `Integer` → int | `Integer` → int | — |
| `UserResponse` | `Integer` → int | — | — |
| `RoleResponse` | `Integer` → int | — | — |

**铁证结论:**
1. 前端的 `z.union([number, string])` 和 adapter **不是幽灵转换**,是对后端真实不一致的正确防御。
2. 后端枚举**基础设施**齐全(`@JsonValue`/`@JsonCreator`),但**应用到 Response DTO 时不彻底**——Task/TestCase 用了枚举类型(输出 string),Project/Document/ChangeRequest/User/Role 退化成 `Integer`(绕过 `@JsonValue`,输出 int)。
3. **C1 治理动作 = 把这些 Response 的 `Integer status/priority` 改成枚举类型**,让 `@JsonValue` 生效。

### 2.2 后端规范化的真实工作清单(基于实测)

| 项 | 实测事实 | 后端真实工作 | 工作量 |
|---|---|---|---|
| **C1 枚举统一** | 枚举基础设施齐全;Project/Document/ChangeRequest/User/Role/TestCase 的 Response 用 `Integer`,绕过 `@JsonValue` | 这些 Response 的 `Integer status/priority/severity` → 对应枚举类型;UserStatus 补 `@JsonValue` | 🟡 中(~6 个 Response) |
| **C2 camelCase** | `DocumentDownloadInfoResponse` 用 `@JsonProperty("file_url")` snake,`DocumentPreviewResponse` 用 camel;无全局策略 | 配 Jackson 全局 `LOWER_CAMEL_CASE`;清 snake 注解 | 🟡 中 |
| **C3 字段名一致** | 前端 `dto.title ?? dto.name` 等漂移为证 | 同实体跨端点字段名统一 | 🟡 中 |
| **角色权威** | 无生产 `tb_role` 种子,`ROLE_*` 码混乱重复 | 种子 + 单一 roleCode 词汇 + 去重 | 🟡 中 |

### 2.3 边界(做到什么、不做什么)

**做**:Response 字段类型统一用枚举(C1)、全局 camelCase(C2)、字段名一致(C3)、角色种子(C-角色)。DB 存 int 不动,枚举类已有的 `code` 字段保留做转换。
**不做**:不补 bug/test_plan/sprint 缺失的表/Controller(产品范围);不做 `/api/v2` 版本化(C4 渐进,原位改)。

### 2.4 落地细节(Jackson 严格模式,避免切换期连锁崩溃)

后端推行 C2 全局 camelCase 时,必须**区分序列化与反序列化的严格度**,否则前端未适配的旧参数会让后端直接崩溃:

- **反序列化(入参,后端接收)**:`FAIL_ON_UNKNOWN_PROPERTIES = false`。C4 渐进推进期间,前端逐模块切换,未切换模块仍发旧字段;后端宽容未知字段,避免一次性崩溃,给过渡期留容错。
- **序列化(出参,后端返回)**:**严格限定**。Response 必须按 C1/C2 规范输出(枚举字符串、camelCase),这是前端 `z.infer` 能正常工作的前提;出参不严格 = 契约又回到不一致。
- 配置位置:Spring Boot 的 Jackson `ObjectMapper` / `Jackson2ObjectMapperBuilderCustomizer` Bean,全局一处。

---

## 第三节 / 前端两个治理 track

### Track A — 契约消债(adapter 消亡,schema/type 合并)

**目标:消除 1571 行 adapter 的三类债,让前端从"转换器"退回"消费者"。**

| adapter 债 | 实测证据 | 后端就绪后前端动作 |
|---|---|---|
| 枚举 int↔string | Response 类型四分五裂 | schema `z.union([number,string])` → `z.string()`;删映射表(~800 行) |
| snake↔camel | `@JsonProperty("file_url")` vs `@JsonProperty("documentId")` | 删 adapter 双取;schema 直接 `z.infer`(~500 行) |
| 字段漂移兜底 | `dto.title ?? dto.name` | 删 `??` 兜底(~200 行) |

**终极形态:schema(DTO)与 type(domain)合并为单轨。** 后端契约干净后 DTO 即 domain,adapter 整体退场。唯一保留:跨实体聚合(如后端 `User` 组装成 `Task.assignee`)。

**依赖:必须等后端 C1/C2/C3 就绪后逐模块做。**

### Track B — 权限边界层(纵深防御)

| 层 | 当前状态 | 治理动作 | 依赖 |
|---|---|---|---|
| **路由守卫** | `RequireAuth` 只查 token;`RequirePermissions` 已实现但未接线 | 激活 `RequirePermissions`,每业务路由按权限串 gating | 后端角色权威 |
| **菜单过滤** | `useMenuItems` 用 `.every()`(AND) | 与守卫共用同一判定函数 | 同上 |
| **操作级(按钮)** | 0 处实现 | `<Can permission>` / `useCan()`,应用所有写操作 | 同上 |
| **UserRole 统一** | enum vs Zod 双重定义 | 统一为单一 Zod 字面量联合,画像不参与 gating | 前端单边 |
| **feature flag** | 无系统 | 正式 flag 系统(替代临时 `enabled`) | 前端单边 |

**Track B 部分可前端单边先行**:UserRole 统一、flag 系统、`<Can>` 框架不依赖后端;权限串具体值依赖后端角色权威 → "框架先建、串值随后端就绪填充"。

**两 track 互不阻塞,共享同一后端前置(契约规范化),依赖不同具体项。**

---

## 第四节 / 模块渐进推进顺序与"完成"标准

### 4.1 排序三维依据(均为实测)

| 模块 | 契约(Integer字段需改) | 后端表 | Controller | adapter行数 |
|---|---|---|---|---|
| 任务 | 🟢 status+priority=枚举 | ✅ tb_task | ✅ 真实 | 105 |
| 项目 | 🔴 status+priority=Integer | ✅ tb_project | ✅ 真实 | 255 |
| 变更 | 🟡 status=String,priority=Integer | ✅ tb_change_request | ✅ 真实 | 245 |
| 文档 | 🟡 status=String,priority=Integer | ✅ tb_document | ✅ 真实 | 260 |
| 通知 | 轻量 | ✅ tb_notification | ✅ 真实 | 104 |
| 搜索 | — | ✅(DB非ES) | ✅ | 16 |
| 测试 | 🟡 severity=Integer | ✅ tb_test_case | 🔴 bug/plan=mock | 542 |

### 4.2 推进顺序

```
阶段0:基础设施 + 止血(前端单边,无需等后端)
  ├─ Track B 框架:统一 UserRole、激活 RequirePermissions、<Can> 组合式 API、feature flag 系统
  ├─ 护栏:adapter 的 ?? 兜底改 fail-loud(见第五节)
  └─ 删除/隔离 AI god-store(D2 已拍板)

阶段1:任务模块(契约最干净,跑通模式)
  ├─ 后端:tb_task 已齐;TaskResponse 已用枚举 → 几乎不用改
  ├─ Track A:删 task-adapter 的 int↔string 映射;schema union→string
  └─ Track B:操作级权限应用到任务编辑/状态流转

阶段2:项目模块(后端齐,示范 Integer→枚举改造)
  ├─ 后端:ProjectResponse status/priority Integer→枚举(C1)
  ├─ Track A:删 project-adapter
  └─ Track B:项目 CRUD 操作级权限

阶段3:变更模块
  ├─ 后端:ChangeRequestResponse.priority Integer→枚举;C3 字段名(影响分析对齐)
  ├─ Track A:删 change-adapter
  └─ Track B:变更审批操作级权限

阶段4:文档模块
  ├─ 后端:DocumentResponse.priority Integer→枚举;C2 清 snake 注解;补缺表(folder/relation/anchor)
  ├─ Track A:删 document-adapter
  └─ Track B:文档编辑/批注采纳操作级权限

阶段5:通知 + 搜索(轻量收尾)
  └─ Track A:删 notification-adapter + search-adapter

阶段6:测试模块(后端半假,放最后)
  ├─ 前置:后端补 tb_bug/tb_test_plan + 去 mock(产品范围)
  ├─ 后端:TestCaseResponse.severity Integer→枚举
  └─ Track A:删 test-adapter(最大,542行)
```

### 4.3 每个模块的"完成"标准(DoD)

**Track A(每模块):**
- [ ] 后端该模块 Response 字段类型统一(枚举/字符串,无 Integer 绕过)
- [ ] 前端 schema union 收窄为单一类型
- [ ] 该模块 adapter 删除(或仅保留跨实体聚合)
- [ ] `contract-diff` 守门通过
- [ ] `tsc` + `vitest` + `eslint` 全绿

**Track B(阶段0 一次建好;模块级随阶段应用):**
- [ ] 统一 `UserRole`(Zod 单一来源,删 `types/global.ts` enum)
- [ ] `RequirePermissions` 激活到路由
- [ ] `<Can>` 组合式 API 可用,该模块写操作全部应用
- [ ] feature flag 系统就位(替代临时 `enabled`)

---

## 第五节 / 过渡期护栏(fail-loud / flag / 回滚)

### 5.1 fail-loud(替代静默 `??` 兜底)

当前 adapter 的 `dto.title ?? dto.name`、`dto.parentTaskId ?? dto.parentId` 是**静默兜底**——后端偷偷改了字段,前端不报错地用旧值,bug 隐匿。治理:在 schema 校验层或 adapter 边界,对**契约约定的字段缺失**抛错而非回退。

- **保留的兜底**:真正可选字段(如 `dueDate` 可空)用 `optional()`,这是合法的可空语义。
- **改 fail-loud 的**:契约约定必有的字段,若后端漂移成另一个名字,`z.infer` 解析时该字段为 `undefined` → 显式校验缺失即报错。
- **schema 落地**:Zod schema 用严格模式(`z.strict()` 或 `.required()`),未声明字段/必填缺失抛 `ZodError`。
- **ZodError 捕获与上报(fail-loud 的闭环)**:`ZodError` 不能只抛到控制台就消失,必须有可见的闭环机制——
  - **单一捕获点**:在全局 Axios/Request 响应拦截器(`api/request.ts`)的 schema 校验处统一 catch `ZodError`,而非每个 hook 各自处理。
  - **开发环境**:校验失败立即弹出 fail-loud 提示框(显示哪个端点、哪个字段漂移、期望 vs 实际)。
  - **生产环境**:上报至前端监控平台(Sentry/自建埋点),含端点路径、字段差异、traceId;不弹窗打扰用户,但问题不漏。
  - 目的:把"后端契约漂移"从**隐匿 bug**(静默 `??`)变成**可见信号**(报错/告警),倒逼后端修(呼应治理原则 2)。

### 5.2 feature flag 守门

每模块契约切换在 flag 后进行:后端先在测试环境改契约 → 前端在该模块的 flag 后切到新 schema/删 adapter → 验证通过 → 打开 flag。出问题可回滚到 adapter 版本(flag 关闭 = 走旧 adapter 路径)。

> 注:止血阶段已用临时 `enabled` 字段隐藏空壳菜单。阶段0 升级为正式 flag 系统(`config/features.ts` + `useFeatureFlag(key)` hook),临时 `enabled` 收敛其中。

### 5.3 回滚机制

- 每模块切换前,后端测试环境先验证;前端在 flag 后切;出问题 flag 关闭即回滚到 adapter。
- 每模块是一个独立 commit/PR,单独可回滚,不耦合其他模块。

### 5.4 contract-diff 守门

每次 Controller / `api/modules/*.ts` 变更后跑,检测契约漂移。模块切换时:后端改完跑 diff 确认契约对齐 → 前端再删 adapter。

---

## 附录 / 不在本治理范围(明确边界)

- **bug/test_plan/sprint 后端缺失**:测试模块的后端是 mock,补表/补实现是产品范围决策,本治理只规范化"已存在的契约",不决定"是否补缺失功能"。
- **AI god-store(D2)**:712 行拟真自主 Agent 违反已拍板 D2,阶段0 删除/隔离,但不重做 AI Track A 启发式(那是独立工作)。
- **工作台重构**:9 个写死工作台 → 1 壳 + config widgets,是独立的架构重构,本治理不涉及。
