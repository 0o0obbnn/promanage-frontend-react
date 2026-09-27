/**
 * 安全工具函数
 * 提供 XSS 防护的 HTML 清理功能
 */

import DOMPurify from 'dompurify'
import type { Config as DOMPurifyConfig } from 'dompurify'

/**
 * 清理 HTML 内容，防止 XSS 攻击
 * @param html 需要清理的 HTML 字符串
 * @param options 清理选项
 * @returns 清理后的安全 HTML
 */
export function sanitizeHtml(html: string, options?: DOMPurifyConfig): string {
  if (!html || typeof html !== 'string') {
    return ''
  }

  // 默认配置：只允许基本的文本格式
  const defaultOptions: DOMPurifyConfig = {
    ALLOWED_TAGS: ['b', 'i', 'em', 'strong', 'p', 'br', 'ul', 'ol', 'li'],
    ALLOWED_ATTR: [],
    KEEP_CONTENT: true,
    ...options
  }

  return String(DOMPurify.sanitize(html, defaultOptions))
}
