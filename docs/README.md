---
kind: 参考
status: 当前
updated: 2026-06-18
role: entrypoint
authority: frontend-react
---

# ProManage React 文档入口

React 前端已经进入实际实施阶段，本目录维护 React 的范围、架构、模块详设和交接状态，不再统一称为“迁移草案”。

## 消费顺序

| 顺序 | 文档 | 用途 |
|---|---|---|
| 1 | [REACT-REWRITE-SCOPE.md](./REACT-REWRITE-SCOPE.md) | 当前重写范围、顺序和完成定义 |
| 2 | [ARCHITECTURE-REVIEW.md](./ARCHITECTURE-REVIEW.md) | React 架构与旧版债务评审 |
| 3 | [FUNCTIONAL-DESIGN.md](./FUNCTIONAL-DESIGN.md) | 功能全景设计 |
| 4 | [module-specs/](./module-specs/) | 模块字段、状态机、关联和缺口 |
| 5 | [REWRITE-PROGRESS.md](./REWRITE-PROGRESS.md) | 实施进度 |
| 6 | [HANDOFF.md](./HANDOFF.md) | 开发交接和仓库现状 |

## 上游权威

- 产品和共享需求：`../../promanage-backend/docs/00-产品/`、`../../promanage-backend/docs/01-需求/`
- 数据库：`../../promanage-backend/docs/03-数据库/`
- API：`../../promanage-backend/docs/04-接口/openapi.yaml`
- Vue 旧版行为和设计参考：`../../promanage-frontend/docs/`

React 文档负责 React 的实现选择和适配，不得重新定义 backend 权限、API 或数据库事实。Vue 的 Ant Design Vue、Pinia 等框架约束只作迁移参考，不自动成为 React 规范。

`../../essential-docs/` 是历史快照，不作为当前开发输入。
