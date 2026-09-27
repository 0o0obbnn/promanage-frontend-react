# 模块权限与实施结果复核链 (Audit Evidence)

本文档记录了对项目模块 Track A/B 状态的审查与代码级别的证据链。复核结果完全遵循“无证据不宣称（Evidence before assertions always）”的准则。

## 1. Task 1：项目模块 API 对齐 (Blocked / 暂未清理)

**结论**：目前的 `project-adapter.ts` 仍然保留着针对整数和字符串类型的兜底逻辑。这是因为依赖的后端 API (C1) 尚未部署 Enum 更新，前端需要兼顾新老数据结构的平滑过渡。
**代码依据**：`src/lib/project-adapter.ts:16`
```typescript
export function mapStatusToDomain(status: number | string): ProjectStatus {
  let finalStatus = 0
  if (typeof status === 'string') {
    if (isProjectStatus(status)) {
      return status
    }
    // 依然保留 parseInt 逻辑，等待后端彻底切换
    const parsed = parseInt(status, 10)
```

---

## 2. Task 2：变更模块门禁 (Change Module Track B)

**结论**：变更模块的列表页与详情页中，所有的读写操作按钮均已成功包裹基于 `<Can>` 组件的门禁验证代码。
**代码依据**：

*   **列表页** (`src/pages/change/index.tsx`)：
    ```tsx
    186: <Can permission="change:create" fallback={null}>
    210: <Can permission="change:create" fallback={null}>
    ```
*   **详情页及组件** (`src/pages/change/detail.tsx`)，包含了提交、取消、启动、确认完成等核心动作的拦截：
    ```tsx
    277: <Can permission="change:update" fallback={null}> {/* 提交审核 */}
    292: <Can permission="change:update" fallback={null}> {/* 取消变更 */}
    307: <Can permission="change:approve" fallback={null}> {/* 开始实施 */}
    322: <Can permission="change:approve" fallback={null}> {/* 确认完成 */}
    337: <Can permission="change:update" fallback={null}> {/* 退回草稿 */}
    ```

---

## 3. Task 3：文档模块门禁 (Document Module Track B)

**结论**：文档模块的列表页与详情页核心写操作均已经包裹了 `<Can>` 组件。其中，针对 `detail.tsx` 的遗漏部分已经在本次实施中全部补齐。
**代码依据**：

*   **列表页** (`src/pages/document/index.tsx`)：
    ```tsx
    285: <Can permission="document:create" fallback={null}> {/* 上传新文档 */}
    297: <Can permission="document:create" fallback={null}> {/* 新建 MD 文档 */}
    501: <Can permission="document:delete" fallback={null}> {/* 删除操作 */}
    ```
*   **详情页** (`src/pages/document/detail.tsx`) (本次实施核心补充)：
    ```tsx
    526: <Can permission="document:update" fallback={null}> {/* 历史版本回滚 */}
    684: <Can permission="document:update" fallback={null}> {/* 在线编辑文档 */}
    695: <Can permission="document:update" fallback={null}> {/* 编辑文档信息 */}
    709: <Can permission="document:update" fallback={null}> {/* 上传新版本 */}
    736: <Can permission="document:delete" fallback={null}> {/* 彻底删除该文档 */}
    ```

---

## 4. Task 4：通知模块引入 TanStack Query + Zod 防腐层

**结论**：系统正在使用 Zod schema 来解析 `TanStack Query` 请求的通知层，相关的组件也已迁移为直接调用新 Hook，而非直接发送裸 API 请求。
**代码依据**：

*   **核心防腐层调用点** (`src/hooks/useNotification.ts:24-28`)，利用 Zod 强制断言校验 API 响应：
    ```typescript
    export function useNotifications(params?: NotificationQueryParams, enabled = true) {
      return useQuery({
        queryKey: ['notifications', params],
        queryFn: async (): Promise<PageResult<Notification>> => {
          const raw = await notificationApi.getNotifications(params)
          // Zod 解析 API 响应数据
          const parsed = PageResultSchema(NotificationDtoSchema).parse(raw) 
          return { ... }
        }
      })
    }
    ```
*   **页面替换证据** (`src/pages/notification/index.tsx:24`)：
    ```tsx
    import {
      useNotifications, // 已经全量替换为经过 Zod 验证的 Custom Hook
      useNotificationUnreadCount,
      useMarkNotificationAsRead,
      /* ... */
    } from '@/hooks/useNotification'
    ```

---
*复核时间：2026-07-07*
