/**
 * 全局错误边界（M3-10）。
 *
 * 捕获子树渲染期未处理的运行时异常，降级展示 500 页面而非白屏。
 * 在 App.tsx 包裹 <ErrorBoundary> 即可生效。
 */
import React from 'react'
import { ServerErrorPage } from './ServerError'

interface State {
  hasError: boolean
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false }
  }

  static getDerivedStateFromError(): State {
    return { hasError: true }
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    // 仅记录，不吞异常（R6）：交由上层日志/监控
    console.error('[ErrorBoundary] runtime error:', error, info.componentStack)
  }

  render() {
    if (this.state.hasError) {
      return <ServerErrorPage />
    }
    return this.props.children
  }
}
