# API 层与后端契约

本页描述前端如何与后端 REST API 通信：分层结构、传输层行为、错误协议与契约类型来源。

## 分层结构

```text
组件 → hooks/*（useQuery/useMutation）→ api/modules/*.ts（端点定义）→ api/request.ts（axios 传输层）→ 后端
```

- **`src/api/modules/`**：14 个模块文件，与后端控制器一一对应——`auth`、`project`、`task`、`test`、`document`、`change`、`dashboard`、`notification`、`inbox`、`feed`、`search`、`user`、`workspace`、`system`（目录实测）。每个文件只做「URL + 方法 + 泛型返回」的薄封装，例如项目模块的列表查询（`src/api/modules/project.ts:20-22`）。
- **`src/api/request.ts`**：唯一 axios 实例。自述为「纯传输层」——加 Authorization 头、处理 401 刷新、把一切失败转成类型化 `ApiError` 抛出、绝不弹 toast、绝不做去重（去重由 TanStack Query 按 queryKey 承担）（`src/api/request.ts:1-11`）。
- **`src/api/generated/api-types.ts`**：由 `pnpm gen:api`（openapi-typescript）从根目录 `openapi.json` 生成（`package.json:14`）。

## 契约来源与规模

仓库根目录的 `openapi.json` 是后端契约快照，实测含 **197 个 path**（`python3 -c "import json; ..."` 实测输出），前缀以 `/api/v1/...` 为主，另有 `/api/folders/{folderId}/shares*`、`/api/shares/*` 等文档分享端点。CLAUDE.md 指出权威 OpenAPI 位于 `../promanage-backend/docs/04-接口/openapi.yaml`（`CLAUDE.md:24`）。开发环境 `/api` 由 Vite 代理到 `http://localhost:8080`（`vite.config.ts:33-39`）。

## axios 实例配置

`src/api/request.ts:31-38`：

- `withCredentials: true` + XSRF cookie/header（`XSRF-TOKEN` → `X-XSRF-TOKEN`）；
- 超时 30s，JSON Content-Type；
- baseURL 取环境变量 `VITE_API_BASE_URL`，经 `normalizeApiBaseUrl` 去尾部斜杠并剥掉结尾 `/api/v1`（`src/api/request.ts:26-29`）——因此模块内的 URL 统一带完整 `/api/v1/...` 前缀。

## 响应信封与解包

成功响应在响应拦截器统一解包 `{code, message, data}` 信封：**`code === 200` 时直接返回 `data`**（后端成功码是 200、不是 0，`CLAUDE.md:24`）；非 200 的业务错误抛 `ApiError`（`src/api/request.ts:118-131`）。`responseType: 'blob'` 的请求（文件下载/预览）跳过解包直接返回数据（`src/api/request.ts:120-122`，`fetchBlob` 见 `src/api/request.ts:195-197`）。

## 错误协议：problem+json（RFC 9457）三形态解析

后端非 2xx 响应统一为 `application/problem+json`（注释引 ADR 0004，`src/api/request.ts:67-69`）。`toApiError()` 兼容三种 body 形态（`src/api/request.ts:84-115`）：

1. **RFC 9457 problem**：含 `type/title/status/detail/errors` 之一即识别（`isProblemLike`，`src/api/request.ts:70-76`；刻意排除含 `code+data` 的成功信封）。映射为携带 `title/detail/fieldErrors/traceId` 的 `ApiError`。
2. **旧 Result 信封**（过渡期兼容）：`{code:number, message:string}` → 简单 `ApiError`。
3. **纯文本/无 body**：以 axios message 或「网络错误」兜底。

`toApiError` 被导出以便单测直接覆盖解析分支（`src/api/request.ts:78-83`）。

## 401 与令牌刷新（单并发）

- 模块级单一 `refreshPromise`：首个 401 触发 `doRefresh()`（POST `/api/v1/auth/refresh` 携带 refreshToken），期间并发的 401 全部等待同一个 Promise，避免旧的订阅者竞态（`src/api/request.ts:40-56,144-156`）。
- 刷新成功：写入新 token/refreshToken，原请求带新 `Authorization` 重放（`src/api/request.ts:152-156`）。
- 刷新失败：清除 token/refreshToken/本地用户信息；在白名单页面（登录/注册/忘记密码）之外广播 `auth:expired` 自定义事件，由 `DefaultLayout` 监听并跳转登录页（`src/api/request.ts:157-170`、`src/layouts/DefaultLayout.tsx:26-35`）。
- 已取消请求不做 401 处理（`axios.isCancel`，`src/api/request.ts:139-141`）。

## 类型化助手

`request.ts` 导出 `get/post/put/del/fetchBlob` 五个泛型函数（`src/api/request.ts:178-197`）。返回类型标注是**未校验的断言**——真正的运行时校验发生在 hooks 层的 Zod `.parse()`（见 [数据访问层](data-layer.md)）。生成类型 `src/api/generated/api-types.ts` 为契约的字面产物；本仓库内未发现业务代码直接 import 它（未找到消费点，以实际代码为准）。

## 端点速览（以项目模块为例）

| 功能 | 方法与路径 | 代码 |
|---|---|---|
| 项目列表 / 详情 | `GET /api/v1/projects`、`GET /api/v1/projects/{id}` | `src/api/modules/project.ts:20-29` |
| 创建 / 更新 / 删除 | `POST`、`PUT`、`DELETE /api/v1/projects...` | `src/api/modules/project.ts:34-50` |
| 归档 / 恢复 | `POST /api/v1/projects/{id}/archive`、`/restore` | `src/api/modules/project.ts:55-64` |
| 成员管理 | `GET/POST/PUT/DELETE /api/v1/projects/{id}/members...` | `src/api/modules/project.ts:69-99` |
| 项目统计 / 编码查重 / 组合视图 | `GET /api/v1/projects/{id}/statistics`、`/check-code`、`?view=portfolio` | `src/api/modules/project.ts:104-120` |

完整端点清单（197 个 path，含 auth/change-requests/dashboard/analytics/admin 等）见根目录 `openapi.json`；各模块端点的中文注释均写在对应 `src/api/modules/*.ts` 文件头。
