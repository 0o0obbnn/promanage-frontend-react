import React from 'react'
import { describe, it, expect, vi } from 'vitest'
import { render } from '@testing-library/react'

/**
 * XSS 防护测试 (Layer A4)
 *
 * AIDraftPreviewCard 把 markdown 正则转 HTML 后通过 dangerouslySetInnerHTML 注入。
 * 本测试验证：注入的草稿即使含 <script> / onerror 等恶意载荷，也必须被 DOMPurify 剥离。
 *
 * 组件无 props，所有数据来自 useCopilotStore()，因此 mock 该 store，
 * 让 activeDraftType === 'weekly_report' 以渲染周报区块（含 dangerouslySetInnerHTML）。
 */

// vi.mock is hoisted to the top of the file by Vitest, so the factory must not
// reference outer-scope variables (they would be uninitialized at call time).
// Define the malicious payload inline inside the factory.
vi.mock('@/stores/useCopilotStore', () => {
  const maliciousDraft =
    '### 正常标题\n' +
    // 使用全角冒号 ： —— 与组件正则 \*\*： 保持一致，使 <strong> 能被转换
    '- **进度**：一切顺利\n' +
    '- 普通条目\n' +
    '<script>alert("xss")</script>' +
    '<img src=x onerror=alert(1)>' +
    '<a href="javascript:alert(2)">点击</a>'
  return {
    useCopilotStore: () => ({
      activeDraftType: 'weekly_report',
      draftWeeklyReport: maliciousDraft,
      copilotState: 'idle',
      agentModeNotice: '',
      draftTasks: [],
      whatIfResult: null,
      correctPrompt: vi.fn(),
      addDraftTask: vi.fn(),
      updateDraftTask: vi.fn(),
      deleteDraftTask: vi.fn(),
    }),
  }
})

import { AIDraftPreviewCard } from '../AIDraftPreviewCard'

describe('AIDraftPreviewCard XSS 防护', () => {
  it('应剥离 <script> / onerror / javascript: 等恶意载荷', () => {
    const { container } = render(<AIDraftPreviewCard />)
    const html = container.innerHTML.toLowerCase()

    // script 标签整段必须被移除
    expect(html).not.toContain('<script')
    expect(html).not.toContain('</script')
    // 内联事件处理器必须被移除
    expect(html).not.toContain('onerror')
    expect(html).not.toContain('onclick')
    // 危险协议必须被中和
    expect(html).not.toContain('javascript:alert')
    // alert 调用本身不应残留
    expect(html).not.toContain('alert(')
  })

  it('应保留安全的 markdown 转换结果（h3 / li / strong）', () => {
    const { container } = render(<AIDraftPreviewCard />)

    expect(container.querySelector('h3')).toBeTruthy()
    expect(container.querySelector('li')).toBeTruthy()
    expect(container.querySelector('strong')).toBeTruthy()
    // class 样式必须保留（ALLOWED_ATTR 含 class）
    const h3 = container.querySelector('h3')
    expect(h3?.getAttribute('class')).toBeTruthy()
  })
})
