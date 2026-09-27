/**
 * 安全存储工具
 * 提供（混淆级）加密的 localStorage 存储。
 *
 * 安全说明（C4）：VITE_STORAGE_SECRET 是 Vite client env，构建时会被内联进 JS 产物，
 * 任何持浏览器 devtools 的用户都能读出 —— 因此本工具仅提供「混淆」，不构成真正的机密保护。
 * 真正敏感的凭据（如 JWT）应改用后端下发的 httpOnly Cookie（需后端配合，列为后续项）。
 */

import CryptoJS from 'crypto-js'

/** 已知占位符密钥模式：部署时必须替换，否则等同公开硬编码密钥（仅校验长度无法识别）。 */
const PLACEHOLDER_SECRET_PATTERN = /change[-_]?me|your[-_]?secret|placeholder|example/i

/**
 * 校验存储密钥是否可用：长度 ≥ 32 且不是已知占位符。
 * 导出以便单测；模块加载时立即调用，配置错误时 fail-loud（C4 安全修复）。
 */
export function assertValidStorageSecret(secret: string | undefined): asserts secret is string {
  if (!secret || secret.length < 32) {
    throw new Error(
      'VITE_STORAGE_SECRET environment variable is required and must be at least 32 characters. ' +
      'Current length: ' + (secret?.length || 0)
    )
  }
  if (PLACEHOLDER_SECRET_PATTERN.test(secret)) {
    throw new Error(
      'VITE_STORAGE_SECRET 仍是占位符默认值，请在部署前替换为随机生成的 32+ 字符密钥（不要提交真实密钥到仓库）。'
    )
  }
}

const SECRET_KEY = import.meta.env.VITE_STORAGE_SECRET
assertValidStorageSecret(SECRET_KEY)

/**
 * 安全存储类
 */
export class SecureStorage {
  /**
   * 设置加密数据
   */
  static setItem(key: string, value: string, encrypt: boolean = true): void {
    try {
      const dataToStore = encrypt ? this.encrypt(value) : value
      localStorage.setItem(key, dataToStore)
    } catch (error) {
      console.error('SecureStorage setItem failed:', error)
    }
  }

  /**
   * 获取并解密数据
   */
  static getItem(key: string, encrypted: boolean = true): string | null {
    try {
      const data = localStorage.getItem(key)
      if (!data) return null
      return encrypted ? this.decrypt(data) : data
    } catch (error) {
      console.error('SecureStorage getItem failed:', error)
      return null
    }
  }

  /**
   * 移除数据
   */
  static removeItem(key: string): void {
    try {
      localStorage.removeItem(key)
    } catch (error) {
      console.error('SecureStorage removeItem failed:', error)
    }
  }

  /**
   * 清空所有数据
   */
  static clear(): void {
    try {
      localStorage.clear()
    } catch (error) {
      console.error('SecureStorage clear failed:', error)
    }
  }

  /**
   * 加密方法
   */
  private static encrypt(data: string): string {
    try {
      return CryptoJS.AES.encrypt(data, SECRET_KEY).toString()
    } catch (error) {
      console.error('Encryption failed:', error)
      throw new Error('Storage encryption failed')
    }
  }

  /**
   * 解密方法
   */
  private static decrypt(encryptedData: string): string {
    try {
      const bytes = CryptoJS.AES.decrypt(encryptedData, SECRET_KEY)
      const decrypted = bytes.toString(CryptoJS.enc.Utf8)
      if (!decrypted) {
        throw new Error('Decryption resulted in empty string')
      }
      return decrypted
    } catch (error) {
      console.error('Decryption failed:', error)
      throw new Error('Storage decryption failed')
    }
  }
}
