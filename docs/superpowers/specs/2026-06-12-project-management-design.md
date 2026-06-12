# 2026-06-12 项目管理模块重构设计 (Project Management Spec)

> **目标**：将 ProManage 旧版项目管理模块重构为 React 版本，确保前后端契约对齐、类型强校验、数据流规范，并实现精致暗色 Bento 栅格界面。

---

## 1. 需求与契约对齐 (FE-BE Alignment)

为了保持“前后端以及需求一致”，我们对以下核心数据结构进行对齐：

### 1.1 项目实体对齐
* **状态映射**：
  * 后端存储 `status` 为 `integer` (0=PLANNING, 1=ACTIVE, 2=COMPLETED, 3=ARCHIVED, 4=SUSPENDED)。
  * 前端定义 `ProjectStatus` 联合类型：`'PLANNING' | 'ACTIVE' | 'COMPLETED' | 'ARCHIVED' | 'SUSPENDED'`。
  * 适配层进行双向映射转换。
* **优先级映射**：
  * 后端存储 `priority` 为 `integer` (1=LOW, 2=MEDIUM, 3=HIGH, 4=URGENT)。
  * 前端定义 `ProjectPriority` 联合类型：`'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT'`。
* **类型映射**：
  * 后端存储 `type` 为 `character varying(50)`。
  * 前端使用联合类型：`'WEB' | 'APP' | 'SYSTEM' | 'OTHER'`。
* **空缺字段处理**：
  * 后端当前版本暂未提供 `is_public`、`allow_join`、`actual_start_date` 数据库字段。
  * **处理策略**：前端 Zod schema 设置这些字段为可选（`.optional()`）或默认值，但在创建与修改项目的写入 Payload 中**不发送这些字段**，防止后端解析报错。UI 层面暂时不提供编辑入口，以符合后端当前实际现状。

### 1.2 成员与角色对齐
* **角色模型**：
  * 旧版前端臆造了 `ProjectRole` 枚举 (OWNER/ADMIN/MEMBER/GUEST)。
  * **对齐策略**：删除所有 `ProjectRole` 定义与判断逻辑。成员角色完全基于后端的 `role_id` (指向全局 `tb_role` 的外键) 及其对应的 `roleCode`/`roleName`。
  * 分配角色时，通过调用 `/api/v1/admin/roles`（系统 API）获取系统角色，从而保持权限模型的绝对统一。

---

## 2. 详细设计 (Detailed Design)

### 2.1 Zod 边界校验 (`src/schemas/project.ts`)
我们使用 Zod 对网络数据传输边界进行强类型校验：

```typescript
import { z } from 'zod'

export const ProjectStatusSchema = z.enum(['PLANNING', 'ACTIVE', 'COMPLETED', 'ARCHIVED', 'SUSPENDED'])
export const ProjectPrioritySchema = z.enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT'])
export const ProjectTypeSchema = z.enum(['WEB', 'APP', 'SYSTEM', 'OTHER'])

// 后端原始 DTO Schema
export const ProjectDtoSchema = z.object({
  id: z.number(),
  name: z.string(),
  code: z.string(),
  description: z.string().nullable().optional(),
  status: z.number(), // int
  priority: z.number().nullable().optional(), // int
  type: z.string().nullable().optional(),
  progress: z.number().default(0),
  ownerId: z.number(),
  ownerName: z.string().optional(),
  icon: z.string().nullable().optional(),
  color: z.string().nullable().optional(),
  startDate: z.string().nullable().optional(),
  endDate: z.string().nullable().optional(),
  actualEndDate: z.string().nullable().optional(),
  memberCount: z.number().optional(),
  taskCount: z.number().optional(),
  documentCount: z.number().optional(),
  createdAt: z.string(),
  updatedAt: z.string()
})

// 前端消费的实体类型
export type ProjectDto = z.infer<typeof ProjectDtoSchema>
```

### 2.2 转换适配器 (`src/lib/project-adapter.ts`)
实现后端原始数据 (`ProjectDto`) 与前端界面消费数据 (`Project`) 的相互转换：

```typescript
import type { Project, ProjectStatus, ProjectPriority } from '@/types/project'
import type { ProjectDto } from '@/schemas/project'

export function toDomainProject(dto: ProjectDto): Project {
  return {
    ...dto,
    description: dto.description || undefined,
    status: mapStatusToDomain(dto.status),
    priority: dto.priority ? mapPriorityToDomain(dto.priority) : undefined,
    type: dto.type ? (dto.type as any) : undefined,
    startDate: dto.startDate || undefined,
    endDate: dto.endDate || undefined,
    actualEndDate: dto.actualEndDate || undefined,
  }
}

export function toDtoProject(project: Partial<Project>): Record<string, any> {
  const result: Record<string, any> = { ...project }
  if (project.status) result.status = mapStatusToDto(project.status)
  if (project.priority) result.priority = mapPriorityToDto(project.priority)
  // 过滤后端没有的字段
  delete result.isPublic
  delete result.allowJoin
  delete result.actualStartDate
  return result
}
```

### 2.3 状态管理与数据访问 (`src/hooks/useProject.ts`)
使用 TanStack Query 代理全部 API 通信，接管项目 CRUD 与成员操作，确保数据缓存与组件逻辑分离：
* `useProjectList(params)`: 查询列表，通过 adapter 处理转换。
* `useProjectDetail(id)`: 查询详情。
* `useCreateProject()`, `useUpdateProject()`, `useDeleteProject()`, `useArchiveProject()`, `useRestoreProject()`: 变更函数，成功后执行 `queryClient.invalidateQueries`。
* `useProjectMembers(projectId)`: 获取成员列表。
* `useAddProjectMember()`, `useUpdateProjectMemberRole()`, `useRemoveProjectMember()`: 成员变更管理。

### 2.4 UI 结构设计

#### A. 项目主页 (`src/pages/project/index.tsx`)
* **指标条 (TelemetryStrip)**：从列表聚合数据中派生或通过 API 统计计算 Active/Healthy/At Risk/Milestones 指标。
* **8:4 Bento 栅格**：
  * 左侧网格展示 `ProjectBentoCard` 项目卡片（含圆角、边框微光悬浮过渡，展示进度条、状态徽章、优先级颜色、以及统计数值）。
  * 右侧展示 `AIInsightPanel` 智能辅助变更分析和 `ActivityTimeline` 活动时间线。
* **新建项目弹窗 (`ProjectFormModal`)**：提供项目名、编码（调用 `checkProjectCode` 异步重名校验）、描述、类型、优先级和周期的配置。

#### B. 项目详情页 (`src/pages/project/detail.tsx`)
* 左侧或上方包含项目概述（`ProjectInfoCard`）与核心指标卡。
* **Tabs 切换**：
  1. **概述 (Overview)**：展示项目活动趋势图表、统计概要。
  2. **成员管理 (Members)**：展示 `ProjectMemberList`，支持添加成员（模糊检索用户，并下拉选择全局 role）、移除成员以及更改成员在当前项目下的 role。
  3. **设置 (Settings)**：提供项目编辑、归档/恢复、以及删除项目的选项（受权限控制）。

---

## 3. 实施步骤

1. **创建 Schema & Adapter**：
   * 新建 `src/schemas/project.ts`
   * 新建 `src/lib/project-adapter.ts`
   * 编写单元测试验证 int ⇄ string 转换逻辑。
2. **编写 API Hooks**：
   * 新建 `src/hooks/useProject.ts`
3. **实现 UI 组件**：
   * 创建项目私有组件文件夹 `src/pages/project/components/`
   * 移植 `ProjectBentoCard`、`ProjectFormModal`、`AddMemberModal` 等核心交互件。
4. **配置页面路由**：
   * 注册 `src/pages/project/index.tsx` 和 `src/pages/project/detail.tsx`。
   * 在路由卫士中加上对应的权限 gating。
5. **单元测试与质量守门**：
   * 确保 `npm run lint` 和 `npm run type-check` 完全通过。
