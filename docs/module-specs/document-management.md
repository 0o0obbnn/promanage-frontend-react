# 文档 / 知识库 — 详细设计与完备性评估

> 证据:FE `types/document.ts`+`api/modules/document.ts`(26 操作);BE `tb_document`/`_version`/`_attachment`(V2 baseline);`@TableName` 实体含 folder/comment/relation/anchor 但 V2 无表。

## 0. 完备性评估结论
**评分:🔴 不完备。** 核心三表(文档/版本/附件)在,但 🔴 **目录、评论、关联、锚点、协同、续传、文件夹共享 在 V2 无表**(实体 `@TableName` 映射存在、仅归档 V1 有建表),意味文档侧的**关联链、深度链接、目录、评论**——产品核心差异化——当前 schema 无持久化。次:🟠 `name` vs `title` 命名漂移;FE `reviewer`/`downloadCount` 无 BE 列。

## 1. 生命周期覆盖
| 阶段 | 现状 | 缺口 |
|---|---|---|
| 上传/创建/编辑(富文本+MD,自动保存) | ✅;BE content/content_type | 🟠 编辑器需单一化 |
| 预览(免下载) | ✅ 文本类;`previewUrl` | 🟠 二进制转换缺 |
| 目录(多级文件夹拖拽) | FE `DocumentFolder`+api | 🔴 V2 无 `tb_document_folder`(`folder_id` 默认 0 指向不存在表) |
| 版本(编号/对比/回滚/备注) | ✅;BE `tb_document_version` | 🟠 BE 无 contentHash/title/size |
| 评论 | FE `DocumentComment`+api | 🔴 V2 无 `tb_document_comment` |
| 深度链接(锚点) | (FE 类型未建模) | 🔴 V2 无 `tb_document_anchor` |
| 关联(文档↔任务/变更/测试) | (FE 类型未建模) | 🔴 V2 无 `tb_document_relation` |
| 协同编辑/断点续传/文件夹共享 | (部分 Controller) | 🔴 V2 无 edit_sessions/upload_sessions/folder_shares 表 |
| 全文搜索 | ✅ 基础 | 🟠 ES 未用(见搜索模块) |

## 2. 数据字典 + FE-BE 对齐

### Document vs `tb_document`
| 语义 | FE | BE | 对齐 |
|---|---|---|---|
| 名称 | **name** | **title** | 🟠 命名漂移(FE 内 CreateDocumentRequest 又用 title) |
| 内容/摘要 | (内容在版本/编辑) summary? | content/summary | 🟠 |
| 文件类型 | fileType `FileType`(枚举) | `type` varchar + `content_type` | 🟠 枚举 vs 双列 |
| 大小/版本/URL | size/version/url | file_size/current_version/file_url | 🟠 命名 |
| 状态 | status `DocumentStatus`(6) | `status` int | 🟠 int↔string |
| 项目/文件夹 | projectId/folderId/folderPath | project_id/`folder_id`(default 0) | 🔴 folder 表缺 |
| 分类/优先级/模板 | categoryId/priority/isTemplate | category_id/priority/is_template | ✅ |
| 浏览/下载 | viewCount/**downloadCount** | view_count | 🟠 **download_count 无 BE 列** |
| 作者/评审人 | author/**reviewer** | creator_id/updater_id | 🔴 **reviewer 无 BE 列**(UpdateDocumentRequest.reviewerId 也无处落) |
| 标签 | tags string[] | (无 tags 列) | 🔴 文档无 tags 列(api 有 updateDocumentTags/getTagList → 标签来源待确认) |
| 发布/归档时间 | publishedAt/archivedAt | (无) | 🟠 派生自 status 变更 |

### DocumentVersion vs `tb_document_version`
| FE | BE | 对齐 |
|---|---|---|
| version/changes/contentType/url | version/change_log/—/file_url | 🟠 changes=change_log |
| isCurrent | (由 tb_document.current_version 判定) | 🟠 |
| contentHash/title/size | ❌ 无 | 🟠 BE 缺 |

### DocumentFolder / DocumentComment(🔴 V2 无表)
FE 类型完整 + api 完整,但 V2 baseline 无对应表(仅归档 V1)→ 当前无持久化。

## 3. 状态机
DocumentStatus:`DRAFT → UNDER_REVIEW → APPROVED → PUBLISHED →(ARCHIVED/DEPRECATED)`。BE int。🟠 evaluate 评审流(reviewer)需 BE 列支撑。

## 4. 关联 / 追溯(🔴 文档侧关联链断)
- 产品要求:文档 ↔ 任务/变更/测试 双向 + 锚点深度链接。
- 现状:`tb_document_relation`/`tb_document_anchor` 实体存在但 V2 无表;FE Document 类型也未建模关联/锚点。→ **两端都缺**,关联链在文档侧完全没落地。
- 注:任务侧用 `tb_task.document_ids` CSV 单向引用文档 → 临时桥,但非双向结构化。

## 5. 缺口与风险
| 缺口 | 类型 | 首期处置 |
|---|---|---|
| folder/comment/relation/anchor/edit/share V2 无表 | BE | 🔴 后端补表;前端先做"无目录的扁平库 + 基础版本/预览" |
| 关联/锚点 FE 类型也未建模 | FE+BE | 🔴 前后端一起补(关联链护城河) |
| name/title 命名漂移 | FE | 🟠 统一 title |
| reviewer/downloadCount/tags 无 BE 列 | BE/契约 | 🟠 BE 补 或 FE 去 |
| status enum int↔string | 契约 | 🟠 adapter+Zod |
| 富文本双编辑器(旧版 tinymce+md) | FE | 🟠 只留 `@uiw/react-md-editor` |

## 6. 目标设计 + 首期取舍
- **首期(做,backing 齐的子集)**:文档 CRUD/上传/下载/版本(列表/上传/回滚/对比)/文本预览/标签(若 BE 支持)。扁平库先行。
- **进 flag/待后端**:目录树、评论、文档关联/锚点、协同编辑、断点续传、文件夹共享、ES 全文。**这些是 🔴 重灾区,务必入 `backend-alignment-issues.md` 推动后端补表。**

## 7. 旧版(Vue)对照
- `document/Detail.vue` 1146、`Editor.vue` 764、`Diff.vue` 559;`views/document/` 11 文件。
- React:编辑器单一化;版本对比独立组件;关联面板待后端就绪。

> BE 硬伤(高优)汇入 issues:补 document folder/comment/relation/anchor/edit_session/upload_session/folder_share 表;tb_document 补 reviewer_id/download_count/tags;name/title 统一。
