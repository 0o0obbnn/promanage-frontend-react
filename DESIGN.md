---
version: alpha
name: ProManage
description: Multi-role project management platform — command-center precision, zero decoration
colors:
  primary: "#5a5bf0"
  body-bg: "#09090b"
  surface: "#18181b"
  surface-raised: "#1f1f23"
  border-subtle: "#27272a"
  border-active: "#3f3f46"
  ink-primary: "#f4f4f5"
  ink-secondary: "#a1a1aa"
  ink-muted: "#71717a"
  ink-disabled: "#52525b"
  accent: "{colors.primary}"
  accent-hover: "#818cf8"
  accent-dim: "#4f46e5"
  accent-glow: "rgba(90,91,240,0.25)"
  status-ok: "#10b981"
  status-warn: "#f59e0b"
  status-danger: "#f43f5e"
  status-info: "{colors.primary}"
typography:
  display:
    fontFamily: "Space Grotesk, Inter, system-ui, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 500
    lineHeight: 1.2
    letterSpacing: "0.04em"
  headline:
    fontFamily: "Inter, system-ui, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 600
    lineHeight: 1.3
  body:
    fontFamily: "Inter, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.6
  label:
    fontFamily: "JetBrains Mono, ui-monospace, monospace"
    fontSize: "0.625rem"
    fontWeight: 600
    lineHeight: 1
    letterSpacing: "0.1em"
  mono:
    fontFamily: "JetBrains Mono, ui-monospace, monospace"
    fontSize: "0.75rem"
    fontWeight: 400
    lineHeight: 1.5
rounded:
  sm: "6px"
  md: "12px"
  lg: "16px"
  xl: "24px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "32px"
  xxl: "48px"
components:
  button-primary:
    backgroundColor: "{colors.accent}"
    textColor: "#ffffff"
    rounded: "{rounded.sm}"
    padding: "8px 16px"
    height: "40px"
  button-primary-hover:
    backgroundColor: "{colors.accent-hover}"
  button-primary-active:
    backgroundColor: "{colors.accent-dim}"
  button-ghost:
    backgroundColor: "transparent"
    textColor: "{colors.ink-secondary}"
    rounded: "{rounded.sm}"
    padding: "8px 12px"
  button-ghost-hover:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink-primary}"
  button-disabled:
    backgroundColor: "{colors.surface-raised}"
  disabled-text:
    textColor: "{colors.ink-disabled}"
  muted-text:
    textColor: "{colors.ink-muted}"
  divider:
    backgroundColor: "{colors.border-subtle}"
    height: "1px"
  active-border-indicator:
    backgroundColor: "{colors.border-active}"
    height: "2px"
  accent-glow-container:
    backgroundColor: "{colors.accent-glow}"
  input:
    backgroundColor: "{colors.body-bg}"
    textColor: "{colors.ink-primary}"
    rounded: "{rounded.md}"
    padding: "8px 12px"
    height: "40px"
  input-focus:
    backgroundColor: "{colors.body-bg}"
    textColor: "{colors.ink-primary}"
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink-primary}"
    rounded: "{rounded.lg}"
    padding: "20px"
  sidebar:
    backgroundColor: "{colors.body-bg}"
    textColor: "{colors.ink-secondary}"
    rounded: "{rounded.sm}"
  topbar:
    backgroundColor: "{colors.body-bg}"
    textColor: "{colors.ink-primary}"
    height: "56px"
  badge:
    backgroundColor: "{colors.surface-raised}"
    textColor: "{colors.ink-secondary}"
    rounded: "{rounded.sm}"
    padding: "2px 8px"
  status-dot-ok:
    backgroundColor: "{colors.status-ok}"
    rounded: "{rounded.xl}"
  status-dot-warn:
    backgroundColor: "{colors.status-warn}"
    rounded: "{rounded.xl}"
  status-dot-danger:
    backgroundColor: "{colors.status-danger}"
    rounded: "{rounded.xl}"
  status-dot-info:
    backgroundColor: "{colors.status-info}"
    rounded: "{rounded.xl}"
---

# Design System: ProManage

## Overview

**Creative North Star: "The Command Center Console"**

ProManage 的设计系统将每个屏幕视为一个独立的控制台面板。信息密度是首要目标，操作路径是最短的直线。界面不解释自己——它展示数据、呈现状态、等待指令。像一个军事级的指挥中心：每个指示灯都有意义，每条线都有目的，没有一块屏幕是"装饰"。

该系统明确拒绝以下风格：Jira/Atlassian 的蓝色渐变企业模板感、SAP 式的密集成堆导航和企业灰、通用 SaaS 模板的千篇一律卡片网格，以及霓虹/赛博朋克的发光特效。ProManage 的视觉语言是**安静的权威**——不靠装饰吸引注意，靠信息密度和交互精度赢得信任。

**Key Characteristics:**

- 暗色基调为默认，深黑背景承载高密度信息流
- 靛蓝作为唯一强调色，极度克制地使用（≤10% 屏幕面积）
- 等宽字体用于系统状态、标签和数据指标，传达"终端在运行"的氛围
- 平坦分层通过色调深浅和微妙边框区分，不依赖阴影
- 所有交互状态清晰可辨：聚焦、激活、禁用一目了然

## Colors

整体色调以 Zinc 中性灰为基础，覆盖从深黑到近白的全灰度梯度。Indigo 靛蓝是唯一的品牌强调色，用于关键操作、活跃状态和焦点指示器。

### Primary

- **专注靛蓝 Indigo Focus** (#5a5bf0): 系统唯一的品牌色。用于主按钮、活跃导航项、焦点环、关键状态指示器。使用的屏幕面积不超过 10%——它的稀缺性就是它的力量。

### Neutral

- **深黑基底 Near-Black Base** (#09090b): 应用外壳、顶部栏、侧边栏的基础背景。不是"深灰"，是接近纯黑的基调。
- **暗面暗板 Dark Surface** (#18181b): 卡片、面板、工作台容器的背景。比基底亮一个层级，通过色调差异而非阴影表达层级。
- **提升暗面 Raised Surface** (#1f1f23): 悬浮元素、下拉菜单、弹出层的背景。比暗面再亮一级。
- **微妙边框 Subtle Border** (#27272a): 默认边框和分割线。几乎不可见，但足以划定区域边界。
- **活跃边框 Active Border** (#3f3f46): 悬停状态下的边框，以及聚焦环的外围。
- **近白主文字 Near-White Ink** (#f4f4f5): 主要文字颜色。不是纯白，保留一丝灰度避免刺眼。
- **银灰副文字 Silver Ink** (#a1a1aa): 副标题、描述性文字、非关键信息。
- **暗灰弱文字 Muted Ink** (#71717a): 占位符文字、时间戳、次要标签。
- **禁用灰 Disabled Ink** (#52525b): 禁用状态的文字和图标。

### Status

- **翠绿确认 Emerald Confirmation** (#10b981): 成功状态、健康指标、在线指示器。带微妙的同色系光晕。
- **琥珀警告 Amber Warning** (#f59e0b): 中度风险、待处理、需要注意的状态。
- **玫红危险 Rose Danger** (#f43f5e): 高危风险、错误状态、破坏性操作。

### Named Rules

**The 10% Rule.** Indigo 强调色的使用面积不超过任何给定屏幕的 10%。如果一个屏幕看起来"很蓝"，说明过度使用了。

**The No-Pure-White Rule.** 文字颜色永远是 #f4f4f5 而非 #ffffff。纯白在深黑背景上会产生光晕和视觉疲劳。

**The Glow Rule.** 状态指示器（在线点、进度条、风险标记）使用同色系 box-shadow 光晕（如 `shadow-[0_0_8px_rgba(16,185,129,0.5)]`）。光晕是唯一被允许的装饰性效果，且仅用于传达"正在运行"的系统状态。

## Typography

**Display Font:** Space Grotesk（系统标签、品牌标识、大写状态标记）
**Body Font:** Inter（正文、标题、导航）
**Mono Font:** JetBrains Mono（数据指标、代码、系统日志、时间戳）

**Character:** 三字体体系传达"终端操作员"气质——Space Grotesk 的几何精确感负责品牌识别，Inter 的中性可读性负责长文本，JetBrains Mono 的等宽节奏负责数据和系统状态。整体不追求优雅，追求可扫描性。

### Hierarchy

- **Display** (500, 1.5rem, letter-spacing: 0.04em, uppercase): 品牌标识（PROMANAGE）、面板标题、工作台名称。全大写 + 宽字距，传达系统级权威感。
- **Headline** (600, 1.125rem, line-height: 1.3): 卡片标题、章节标题。句子大小写。
- **Title** (600, 1rem, line-height: 1.4): 列表项标题、审批项标题、风险项名称。
- **Body** (400, 0.875rem, line-height: 1.6, max-width: 65ch): 正文、描述、帮助文本。行宽不超过 65 字符。
- **Label** (600, 0.625rem, letter-spacing: 0.1em, uppercase): 状态标签（SYS_ACTIVE、API LATENCY、ACTIVE NODES）、指标名称。等宽 + 全大写 + 极宽字距。
- **Mono** (400, 0.75rem): 日志条目、时间戳、命令行输入、代码片段。

### Named Rules

**The Terminal Label Rule.** 所有系统级状态标签和数据指标名称使用 Label 层级（等宽、600 字重、10px、全大写、0.1em 字距）。这不是可选的——这是 ProManage 的"终端在运行"氛围的核心载体。

**The No-Orphan Rule.** 长文本使用 `text-wrap: pretty` 减少孤字。标题使用 `text-wrap: balance` 保持行宽均匀。

## Layout

ProManage 采用结构清晰、排版紧凑的网格与布局规范，旨在在复杂数据中引导用户高效率操作。

### Grid System

- **Bento Grid Layout**: 工作台网格由卡片拼贴（Bento Cells）组成，采用不对称的 12 列响应式网格布局。
- **Column Spacing**: 单元格之间的间距为 `{spacing.md}` (16px) 或 `{spacing.lg}` (24px)。

### Spacing Scale

- **xs** (4px): 极小微调间距，如标签内图标与文字间距。
- **sm** (8px): 紧凑元素间距，如表单项内部元素间距、按钮内边距。
- **md** (16px): 标准网格与内容间隔，卡片标题与内容的垂直距离。
- **lg** (24px): 容器间距、卡片内边距。
- **xl** (32px): 大页面头部下方间距、大容器段落间距。
- **xxl** (48px): 页面外壳主网格边缘内边距。

## Elevation & Depth

ProManage 使用**平坦分层**（Flat Layering）策略。不使用传统 box-shadow 投影来表达层级。

深度通过三种方式传达：
1. **色调阶梯**：`#09090b` → `#18181b` → `#1f1f23`，三级背景色逐层提亮。
2. **边框强度**：`#27272a`（默认）→ `#3f3f46`（悬停/活跃），边框变亮即表示"浮起"。
3. **同色光晕**：状态指示器使用 `box-shadow` 光晕（如绿色在线点 `shadow-[0_0_8px_rgba(16,185,129,0.5)]`），但仅用于传达"正在运行"的状态，不用于表达层级。

### Named Rules

**The Flat-By-Default Rule.** 所有表面默认平坦。不存在"卡片浮起"的概念。层级差异通过色调阶梯表达。如果一个元素看起来需要投影，说明它的背景色选择有误。

**The Glow-as-Status Rule.** `box-shadow` 光晕仅用于表达运行状态（在线、加载中、同步中）。不用于装饰，不用于悬停反馈，不用于表达层级。

## Shapes

圆角规格根据容器尺寸和重要性逐层过渡，既传达精密仪器的硬朗感，又保持人机交互的舒适性。

### Rounded Corners Scale

- **sm** (6px): 按钮、小标签、行内切换状态。小弧度有助于传达高密度的精细操作。
- **md** (12px): 输入框、下拉浮窗、二级卡片容器。
- **lg** (16px): 仪表盘主卡片、列表卡片容器。
- **xl** (24px): 弹出式对话框、底部控制栏 Command Dock。

## Components

### Buttons

- **Shape:** 圆角 6px（rounded-md），紧凑型。
- **Primary:** Indigo 背景（#5a5bf0），白色文字（#ffffff），高度 40px，内边距 8px 16px。用于页面级主操作（提交、确认、创建）。
- **Primary Hover:** 背景切换为更亮的 Indigo（#818cf8），添加微妙的 `shadow-indigo-600/10` 光晕。
- **Ghost:** 透明背景，银灰文字（#a1a1aa），无边框。用于次要操作和工具栏按钮。
- **Ghost Hover:** 背景变为暗面（#18181b），文字变为近白（#f4f4f5）。
- **Destructive:** Rose 背景（#f43f5e），白色文字。仅用于破坏性操作。
- **Outline:** 透明背景 + 微妙边框（#27272a），银灰文字。用于最低优先级的操作。
- **Small Action:** 高度 28px，内边距 4px 10px，字号 10px。用于行内操作（审批、拒绝、查看）。

### Inputs / Fields

- **Style:** 深黑背景（#09090b），微妙边框（#27272a），圆角 12px（rounded-lg），高度 40px，内边距 8px 12px。
- **Focus:** 边框变为活跃色（#3f3f46），外圈聚焦环使用 Indigo（ring-2 ring-indigo-500/30）。
- **Placeholder:** 暗灰文字（#71717a），等同于 muted 层级。
- **Auth Variant:** 无实体边框，仅底部底线（1.5px solid rgba(255,255,255,0.05)）。聚焦时底线展开为全宽 Indigo 色条，带同色系光晕。左侧图标随聚焦从银灰变为近白。

### Cards / Containers

- **Corner Style:** 圆角 16px（rounded-2xl），用于仪表盘卡片和工作台容器。
- **Background:** 暗面（#18181b）或半透明暗面（bg-zinc-900/40）。
- **Border:** 微妙边框（border-zinc-800/80），悬停时边框变亮（hover:border-zinc-700/80）。
- **Internal Padding:** 20px（p-5），头部额外 16px。
- **No Shadow:** 卡片不使用投影。层级通过色调差异表达。
- **Corner Glows (Signature):** 部分关键卡片在左上角和右下角有 Indigo 色的 L 型角标（2px border-t/l 或 border-b/r），传达"精密仪器面板"的氛围。用于可拖拽卡片和关键指标。

### Bento Cells

- **定义:** 工作台网格中的大型内容容器，是仪表盘的核心组织单元。
- **Header:** 标题使用 Label 层级（等宽、大写、宽字距），可选 extra 操作按钮。
- **Content:** 内容区域自适应高度，与标题之间有 border-t 分割线。

### Status Indicators

- **Online Dot:** 2×2px 圆形，翠绿（#10b981），带同色系光晕和脉冲动画（animate-pulse）。
- **Risk Stripe:** 卡片左侧 4px 宽的全高色条——翠绿（健康）、琥珀（中度风险）、玫红（高危风险）。色条是风险卡的签名视觉元素。
- **Progress Bar:** 圆角条形进度指示器，颜色跟随状态色（翠绿/琥珀/玫红）。
- **Badge/Tag:** 紧凑型标签，背景为暗面（#18181b），文字为银灰（#a1a1aa），圆角 6px，内边距 2px 8px。

### Navigation

- **Sidebar:** 深黑背景（#09090b），宽度可折叠。导航项为银灰文字（#a1a1aa），悬停时文字变亮 + 背景微变。
- **Active Item:** 文字变为近白（#f4f4f5），左侧有 Indigo 色指示条或图标高亮。
- **Top Bar:** 深黑背景（#09090b），高度 56px，底部微妙边框（border-zinc-800/80）。左侧品牌标识，右侧搜索和操作。顶部栏不得放置全局业务角色切换 tab。
- **Command Palette:** Cmd+K 触发，居中弹出，暗面背景（#18181b），圆角 16px。是 ProManage 的核心快捷操作入口。

### Role Model

- **真实授权角色 (`authRole`)** 来自登录态和后端权限。它决定普通工作路径、菜单过滤和默认工作台。
- **工作台人格 (`workbenchPersona`)** 只决定工作台布局和信息优先级，不是写权限边界。
- **预览人格 (`previewPersona`)** 只允许出现在系统管理工具内，必须显式进入、只读、可退出、可审计。
- `SUPER_ADMIN` 默认进入系统管理员工作台，查看用户、角色、权限、审计和系统配置健康度，不默认进入 PM、Dev、QA 工作台。
- `VIEWER` 默认进入只读工作台，不复用开发工作台。
- 日常 Dashboard dispatcher 必须忽略预览状态；预览不能改变真实角色、普通导航或个性化卡片保存归属。

### Command Dock (Bottom)

- **Style:** 固定在工作台底部的长条容器，暗面背景（#18181b），圆角 24px（rounded-2xl）。
- **Content:** 左侧系统状态指示（SYS_ACTIVE + 脉冲点），中间命令输入框（等宽字体，左侧 / 前缀），右侧操作按钮。
- **Input:** 深黑背景，微妙边框，圆角 12px，等宽字体，左侧 / 图标，右侧 ⌘K 快捷键提示。

## 6. Do's and Don'ts

### Do:

- **Do** 使用 Zinc 暗色阶梯（#09090b → #18181b → #1f1f23）表达层级。三级背景色是整个系统的骨架。
- **Do** 将 Indigo 强调色限制在 ≤10% 的屏幕面积。稀缺即力量。
- **Do** 为所有系统标签和数据指标使用等宽字体 + 全大写 + 0.1em 字距（Label 层级）。这是 ProManage "终端在运行"氛围的核心载体。
- **Do** 为状态指示器使用同色系光晕（box-shadow），传达"正在运行"的系统感。
- **Do** 使用风险色条（4px 左侧全高色条）标记风险等级——翠绿/琥珀/玫红。
- **Do** 确保暗色主题下文本对比度 ≥ 4.5:1（#f4f4f5 on #09090b ≈ 17.4:1，达标）。
- **Do** 为所有按钮和交互元素提供清晰的聚焦状态（Indigo 聚焦环）。

### Don't:

- **Don't** 使用 Jira/Atlassian 风格的蓝色渐变、圆角卡片堆叠或模板化仪表盘布局。
- **Don't** 使用 SAP/传统企业软件风格的密集成堆导航、大量表格或企业灰。
- **Don't** 使用通用 SaaS 模板的千篇一律卡片网格、渐变 Hero 区或通用仪表盘布局。
- **Don't** 使用霓虹/赛博朋克风格的发光特效、紫蓝渐变或暗底霓虹色。
- **Don't** 使用 box-shadow 投影来表达"浮起"或层级。层级通过色调阶梯表达。
- **Don't** 使用纯白 (#ffffff) 作为文字颜色。始终使用近白 (#f4f4f5)。
- **Don't** 在卡片上使用装饰性渐变或背景图案。
- **Don't** 使用大于 4px 的左侧或右侧色条作为"装饰性边框"。色条仅用于语义性风险标记。
- **Don't** 使用 `background-clip: text` 渐变文字。
- **Don't** 在每个区域标题上方放置小号全角大写追踪文字（eyebrow/kicker）。Label 层级仅用于系统状态标签，不用于区域标题装饰。
