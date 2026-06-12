# 搜索 — 详细设计与完备性评估

> 证据:FE `api/modules/search.ts`(search/getSearchSuggestions/searchProjects/Documents/Tasks/Changes,无独立 FE 类型文件);BE `SearchController` + 搜索抽象层(`SearchBackend` → `DatabaseSearchBackend`/`ElasticsearchSearchBackend`,见 backend CLAUDE.md),无搜索自有表(查询其它实体)。

## 0. 完备性评估结论
**评分:🟡 横向能力,基础可用但全文未落地。** 最大风险:🟠 **搜索仍是 DB 查询而非 ES**(Gap Report 明确"remains database-backed search"),撑不起 PRD"搜索 P95 ≤ 2s / 全文";Search 契约 1/2 实现 + 2 不匹配(`/search/suggestions` 路径/响应、多值过滤)。

## 1. 能力覆盖
| 能力 | 现状 | 缺口 |
|---|---|---|
| 全局搜索 | FE `search(type)` | 🟠 DB 非 ES |
| 分实体搜索(项目/文档/任务/变更) | FE searchProjects/Documents/Tasks/Changes | ✅ |
| 搜索建议 | FE getSearchSuggestions | 🔴 契约不匹配 |
| 多值过滤/高亮/分面 | — | 🟠 缺(ES 能力) |

## 2. 数据/类型
- 无 FE 专用类型(`SearchType` 在 api 内联)→ 🟠 应补 `types/search.ts`(SearchResult<联合实体>、SearchQuery、Suggestion)。
- 后端双后端抽象(DB/ES)良好;ES 容器在但未真正用于检索。
- 结果项需"实体类型判别联合"(project|document|task|change),Zod 校验。

## 3. 状态/流程
查询 → (DB|ES)后端 → 结果(分实体/统一)→ 点击 → 跳转关联实体。

## 4. 关联 / 追溯
- 搜索是关联链的横向入口:跨 项目/文档/任务/变更 检索并跳转。详见 `_relations-and-traceability.md`。

## 5. 缺口与风险
| 缺口 | 类型 | 首期处置 |
|---|---|---|
| ES 未用(DB 检索) | BE | 🟠 全文/分面进 flag,待 ES |
| suggestions 契约不匹配 | 契约 | 🟠 修 + 对齐响应 |
| 多值过滤缺 | BE/契约 | 🟠 后续 |
| FE 无 search 类型 | FE | 🟠 补 types/search.ts + Zod |

## 6. 目标设计 + 首期取舍
- **首期(做)**:基础全局检索 + 分实体搜索 + 跳转;补 FE 类型 + Zod;修 suggestions 契约。
- **进 flag/待 ES**:全文、高亮、分面、多值过滤、相似推荐。

## 7. 旧版(Vue)对照
- `views/search/index.vue` 929、`CommandPalette.vue` 781(命令面板/快捷搜索)。React 端已有 `CommandPalette.tsx` + `cmdk`。
- React:搜索结果用判别联合类型;命令面板复用 cmdk。

> BE 硬伤汇入 issues:ES 全文落地、`/search/suggestions` 契约对齐、多值过滤。
