# 认证 / 用户 / 权限 / 组织 — 详细设计与完备性评估

> 证据:FE `types/global.ts`+`api/modules/{auth,user,system}.ts`+`stores/useAuthStore.ts`+`hooks/useEffectiveRole.ts`+`routes/guards.tsx`;BE `tb_user`/`_role`/`_permission`/`_role_permission`/`_user_role`/`tb_audit_log`/`tb_security_policy`/`organizations`/`organization_audit_logs`。

## 0. 完备性评估结论
**评分:🟡 用户/角色/权限/审计/策略 表齐,但角色模型与组织建模有硬伤。** 最大风险:🔴 **React `UserRole` 枚举原样搬入了幽灵角色**(`VIEWER`、`TESTER='QA'` 重复值 + eslint-disable),**直接违反已拍板的 D1**;🔴 **FE 无 Organization 类型**(BE 有 `organizations` 表),多租户未在前端建模;🔴 **后端角色权威未规范化**(无生产 `tb_role` 种子 + `ROLE_*` 码混乱)。

## 1. 能力覆盖
| 能力 | 现状 | 缺口 |
|---|---|---|
| 登录/注册/找回/改密/刷新/会话 | ✅ `auth` api(10) | — |
| 当前用户 + 权限拉取 | ✅ getCurrentUser/getUserPermissions | — |
| 用户管理(CRUD/搜索/资料) | ✅ `user` api(10) | — |
| 角色 + 权限分配 | ✅ `system` api(getRoleList/getRolePermissions/updateRolePermissions);BE 四表 | 🔴 角色未规范化 |
| 组织(成员/统计/审计) | ✅ getOrganizationMembers/getAuditLogs;BE `organizations`/`organization_audit_logs` | 🔴 FE 无 Organization 类型 |
| 安全策略 | ✅ getPolicyList…;BE `tb_security_policy` | — |
| SSO(SAML)/2FA | ❌ | 🟠 路线图 |

## 2. 数据字典 + FE-BE 对齐

### 权限模型(两轴,D1)
- **权限轴(RBAC,后端权威)**:`tb_user` —(`tb_user_role`)— `tb_role` —(`tb_role_permission`)— `tb_permission`(permission_code/type/url/method/parent_id 树)。FE `RoleInfo{roleCode}`/`UserInfo.roles` 对齐 ✅。
- **画像轴(派生)**:`UserRole` 枚举仅用于"默认工作台视图",不参与 gating。
- 🔴 **FE `UserRole` 枚举问题(global.ts:9-22)**:含 `VIEWER`(幽灵)、`TESTER='QA'`(重复值 + eslint-disable);9+2 项。**违反 D1**——应改为字符串字面量联合、只保留有权限面+UI 的角色、删 VIEWER/TESTER。
- 🔴 **边界 adapter**:后端 `roleCode`(`ROLE_*`,混乱重复)→ 干净 `UserRole`,Zod 校验,**禁 `substring`**。

### UserInfo vs `tb_user`
| FE | BE | 对齐 |
|---|---|---|
| username/email/phone/realName/avatar/status | username/email/phone/real_name/avatar/status | ✅ |
| department/position/bio | department_id/position/(无 bio) | 🟠 department 是 id;bio 无列 |
| roles: RoleInfo[] | 经 tb_user_role | ✅ |
| (无 preferences) | `preferences`(varchar 2000) | 🟠 工作台卡片排序可存此 |

### Organization(🔴 FE 未建模)
- BE `organizations`:name/slug/logo_url/subscription_plan(FREE/BASIC/PROFESSIONAL/ENTERPRISE)/settings(jsonb)/tenant_id;`organization_audit_logs`(独立于 tb_audit_log)。
- FE:无 Organization 类型 → 多租户、组织设置/统计页缺数据模型。🔴 补。
- 注:org 表名为 `organizations`(非 `tb_` 前缀)、审计有两套(`organization_audit_logs` + `tb_audit_log`)→ 命名/职责不一致,记 issue。

## 3. 状态机 / 流程
- 会话:登录→JWT+refresh→刷新→过期/登出(401 白名单见架构评审)。
- 用户 status int(正常/禁用/待激活?)需 BE 取值。

## 4. 关联 / 追溯
- 用户↔角色↔权限 三段;权限 gate 路由(`guards.tsx`)与 widget;审计日志记录所有敏感操作(关联 actor/resource)。

## 5. 缺口与风险
| 缺口 | 类型 | 首期处置 |
|---|---|---|
| UserRole 幽灵角色(违反 D1) | FE | 🔴 改字面量联合,删 VIEWER/TESTER |
| 后端角色未规范化 | BE | 🔴 生产种子 + 单一 roleCode 词汇 |
| FE 无 Organization 模型 | FE | 🔴 补类型 |
| org 表命名/双审计 | BE | 🟠 统一 |
| bio 无列、department 为 id | 契约 | 🟠 对齐 |
| SSO/2FA | BE+FE | 🟠 路线图 flag |

## 6. 目标设计 + 首期取舍
- **首期(必须建对,全局地基)**:认证全流程、边界角色 adapter、`useEffectiveRole`、可组合守卫(requireAuth/requirePermissions/requireRoles,显式 AND/ANY,SUPER_ADMIN 单谓词)、单一权限词汇。
- **进首期(管理台)**:用户/角色/权限/审计 基础页(契约齐)。
- **进 flag**:SSO/2FA、组织高级设置。

## 7. 旧版(Vue)对照
- `guards.ts` 110 行单体守卫 + `roleCode.substring(5)` + 模块级全局重试计数 + SUPER_ADMIN 旁路散落 7 处。
- React `routes/guards.tsx` 已有 ProtectedRoute/PublicRoute 二态、`useEffectiveRole` 已存在(✅ 好底子)——按上面建对,别把 substring/幽灵角色搬进来(global.ts 已搬,需改)。

> BE 硬伤汇入 issues(高优):角色权威规范化(生产种子+单一 roleCode 词汇)、组织表命名与双审计统一、用户 bio/department 对齐。
