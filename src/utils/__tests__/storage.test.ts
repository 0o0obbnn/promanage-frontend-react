import { describe, it, expect } from 'vitest'
import { assertValidStorageSecret } from '../storage'

/**
 * 存储密钥校验回归测试（C4 安全修复）。
 * 验证：仅校验长度不足以拦截已知占位符；占位符（含部署默认值）必须被拒绝。
 */
describe('assertValidStorageSecret', () => {
  it('接受足够长的随机密钥', () => {
    expect(() => assertValidStorageSecret('s3cure-random-' + 'x'.repeat(40))).not.toThrow()
  })

  it('拒绝缺失或过短的密钥', () => {
    expect(() => assertValidStorageSecret(undefined)).toThrow()
    expect(() => assertValidStorageSecret('short')).toThrow()
    expect(() => assertValidStorageSecret('x'.repeat(31))).toThrow()
  })

  it('拒绝已知占位符（即便长度达标）', () => {
    // 生产环境曾提交的占位符默认值
    expect(() => assertValidStorageSecret('change-me-to-a-random-32-plus-char-secret')).toThrow(/占位符/)
    expect(() => assertValidStorageSecret('your-secret-key-must-be-32-chars-long-xx')).toThrow(/占位符/)
  })

  it('不会误伤合法的开发密钥', () => {
    // .env.development 使用的非占位符开发值不应被拒绝
    expect(() => assertValidStorageSecret('dev-storage-secret-key-must-be-32-chars-long')).not.toThrow()
  })
})
