import { describe, it, expect } from 'vitest'
import { execSync } from 'child_process'
import { readFileSync } from 'fs'
import { resolve } from 'path'

// 锚定仓库根目录, 不依赖 vitest 运行时 cwd
const repoRoot = resolve(import.meta.dirname, '../../..')

describe('a11y 回归断言 (Layer C)', () => {
  it('src/ 不应含 text-zinc-500（对比度不足 WCAG 1.4.3 AA）', () => {
    const out = execSync("grep -rn 'text-zinc-500' src/ --include='*.tsx' --include='*.ts' | grep -v 'generated/' | grep -v '__tests__/' || true", { cwd: repoRoot }).toString()
    expect(out.trim()).toBe('')
  })

  it('src/ 不应含 text-zinc-600（对比度不足）', () => {
    const out = execSync("grep -rn 'text-zinc-600' src/ --include='*.tsx' --include='*.ts' | grep -v 'generated/' | grep -v '__tests__/' || true", { cwd: repoRoot }).toString()
    expect(out.trim()).toBe('')
  })

  it('src/index.css 应含全局 :focus-visible 规则 (WCAG 2.4.7 AA)', () => {
    const css = readFileSync(resolve(repoRoot, 'src/index.css'), 'utf-8')
    expect(css).toMatch(/:focus-visible\s*{/)
    expect(css).toMatch(/outline.*#818cf8|outline.*indigo/i)
  })

  it('src/index.css 的 prefers-reduced-motion 规则应归零 animation (WCAG 2.3.3)', () => {
    const css = readFileSync(resolve(repoRoot, 'src/index.css'), 'utf-8')
    expect(css).toMatch(/prefers-reduced-motion[\s\S]*animation-duration/)
  })

  it('auth Login.tsx 不应含 tabIndex={-1} (WCAG 2.1.1 A)', () => {
    const src = readFileSync(resolve(repoRoot, 'src/pages/auth/Login.tsx'), 'utf-8')
    expect(src).not.toMatch(/tabIndex=\{-1\}/)
  })

  it('CyberProgress 应含 role=progressbar + aria-valuenow (WCAG 4.1.2 A)', () => {
    const src = readFileSync(resolve(repoRoot, 'src/pages/dashboard/components/CyberProgress.tsx'), 'utf-8')
    expect(src).toMatch(/role="progressbar"/)
    expect(src).toMatch(/aria-valuenow/)
  })

  it('src/pages 不应含原生 alert() 调用 (Layer C6)', () => {
    const out = execSync("grep -rn 'alert(' src/pages/ || true", { cwd: repoRoot }).toString()
    // 过滤掉测试文件与注释行, 剩余应为空
    const lines = out.split('\n').filter((l) => l && !l.includes('.test.') && !l.trim().startsWith('//'))
    expect(lines.join('\n').trim()).toBe('')
  })

  it('src/pages 不应含原生 confirm() 调用 (Layer C6)', () => {
    const out = execSync("grep -rn 'confirm(' src/pages/ || true", { cwd: repoRoot }).toString()
    // 过滤掉测试文件与注释行, 剩余应为空
    const lines = out.split('\n').filter((l) => l && !l.includes('.test.') && !l.trim().startsWith('//'))
    expect(lines.join('\n').trim()).toBe('')
  })
})
