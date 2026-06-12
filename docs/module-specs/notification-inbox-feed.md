# 通知 + 协作收件箱 + 订阅 Feed — 详细设计与完备性评估

> 证据:FE `types/notification.ts`+`api/modules/{notification,inbox,feed}.ts`;BE `tb_notification`/`_rules`/`tb_subscription`(+`tb_content_follow` 实体)。

## 0. 完备性评估结论
**评分:🟡 实体表在,但 API 实现度低 + 字段/规则模型不一致。** 最大风险:🟠 **通知 API 仅 2/7 实现**(规则引擎/摘要/批量 缺,Deep Analysis 审计);🔴 通知规则模型 FE≠BE;🟠 `tb_notification` 无 priority/sender/link 列。收件箱为聚合(合理,无表)。

## 1. 生命周期/能力覆盖
| 能力 | 现状 | 缺口 |
|---|---|---|
| 站内通知 列表/未读/已读/批量/清理 | FE api 全;BE `tb_notification` | 🟠 BE 端点仅 2/7 |
| 实时推送 | WebSocket `/ws` | ✅(接 Query 失效,勿在 store 弹 toast) |
| 通知设置(渠道/类型开关) | FE `NotificationSettings` | 🟠 |
| 通知规则(过滤/转发) | FE `NotificationRule`;BE `tb_notification_rules` | 🔴 模型不同(见 §2) |
| 摘要(digest) | BE `digest_mode`/`digest_window`/`digest_dispatched` | 🔴 FE 未建模 |
| 协作收件箱(待办/审批/认领/转派/归档) | FE `inbox` api(10) | ⚠️ 聚合,无表(合理) |
| 订阅 Feed | FE `feed.list`;BE `tb_subscription`/`tb_content_follow` | 🟠 |

## 2. 数据字典 + FE-BE 对齐

### Notification vs `tb_notification`
| 语义 | FE | BE | 对齐 |
|---|---|---|---|
| 类型 | type `NotificationType`(8) | `type` varchar | 🟠 值对齐 |
| 优先级 | priority `NotificationPriority` | ❌ 无列 | 🔴 BE 缺 priority |
| 标题/内容 | title/content | title/content | ✅ |
| 已读 | isRead/readAt | is_read | 🟠 无 readAt(只有 is_read) |
| 关联 | relatedId/relatedType | related_id/related_type | ✅(关联链桥) |
| 发送者/链接 | sender/link | ❌ 无 | 🔴 BE 缺 |
| 摘要 | ❌ 无 | digest_dispatched/digest_dispatch_time | 🟠 FE 缺 |

### NotificationRule vs `tb_notification_rules`(🔴 模型不同)
- FE:`{ name, trigger:{field,operator,value}, channels:['email'|'push'|'desktop'], enabled }`(条件触发器模型)。
- BE:`{ event_type, channel(IN_APP/...), enabled, digest_mode, digest_window_minutes }`(按事件类型 × 渠道 + 摘要)。
- 结论:🔴 FE 是"字段条件→渠道",BE 是"事件类型→渠道+摘要",且 channel 取值不同(FE desktop vs BE IN_APP)。须前后端统一规则模型(建议采用 BE 的 event_type×channel+digest,FE 去掉自创条件 DSL 或后端支持之)。

## 3. 状态机
通知:`未读 → 已读`(+ 删除/清理);Inbox 项:`待处理 → 已认领/已审批/已拒绝/已转派/已归档`。摘要:`待派发 → 已派发`。

## 4. 关联 / 追溯
- 通知/收件箱靠 `related_id`+`related_type` 指向 任务/变更/文档/测试 → 一键跳转(关联链)。WebSocket 推送 → `invalidateQueries`。详见 `_relations-and-traceability.md`。

## 5. 缺口与风险
| 缺口 | 类型 | 首期处置 |
|---|---|---|
| 通知 API 2/7 | BE | 🟠 首期只做列表/已读;规则/摘要 flag |
| 规则模型 FE≠BE | 契约 | 🔴 统一模型 |
| priority/sender/link 无 BE 列 | BE | 🟠 BE 补 或 FE 去 |
| 摘要 FE 未建模 | FE | 🟠 后续 |

## 6. 目标设计 + 首期取舍
- **首期(做)**:通知中心(列表/未读数/已读/批量)+ WebSocket 实时 + 收件箱(待办/审批)。
- **进 flag**:通知规则引擎、摘要(digest)、转发渠道。

## 7. 旧版(Vue)对照
- `notification/Settings.vue` 663、`notification/index.vue` 581;notification store **600 行混 5 职责 + store 内弹 toast**。
- React:拆 `useNotificationsQuery`/mutations + WebSocket hook(转 Query 失效)+ 音频/桌面副作用 hook;toast 仅组件/全局 cache 回调层。

> BE 硬伤汇入 issues:通知端点补齐(规则/摘要/批量)、规则模型统一、tb_notification 补 priority/sender/link、readAt。
