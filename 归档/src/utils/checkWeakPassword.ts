import { authClient } from "~/services/java/clients"
import { encryptPassword } from "~/services/java/login"

/**
 * 弱密码管理器（单例）
 * - 存储当前密码
 * - 检测密码是否为弱密码
 * - 清空已存储密码
 * - 获取弱密码状态
 */
export class WeakPasswordManager {
  private static instance: WeakPasswordManager | null = null

  private storedPassword: string | null = null
  private userUid: string | null = null
  private isWeakPassword = false
  // 是否强制修改
  public forceUpdate = false
  // 弱密码类型 1: 弱密码 2: 帐密相同 3: 超过一个月未使用密码
  public weakPasswordType = 0

  private constructor() {}

  public static getInstance(): WeakPasswordManager {
    if (!WeakPasswordManager.instance) {
      WeakPasswordManager.instance = new WeakPasswordManager()
    }

    return WeakPasswordManager.instance
  }

  /**
   * 保存密码并更新弱密码状态
   */
  public setPassword(password: string, userUid: string) {
    if (password && userUid) {
      this.storedPassword = password ?? ""
      this.userUid = userUid ?? ""
    }
  }

  /**
   * 获取当前保存的密码
   */
  public getPassword(): string | null {
    return this.storedPassword
  }

  /**
   * 检测密码是否为弱密码
   * - 如果提供 `password` 参数，将基于该参数检测并返回结果，同时不会改变已存储密码
   * - 如果不提供参数，则基于当前存储的密码检测，并更新内部弱密码状态
   */
  public async checkWeak(password?: string) {
    if (typeof password === "string" && this.userUid) {
      return await this.evaluateIsWeak(password, this.userUid)
    }

    const current = this.storedPassword ?? ""
    const result = await this.evaluateIsWeak(current, this.userUid ?? "")
    this.isWeakPassword = result

    return result
  }

  /**
   * 获取弱密码状态（基于上一次对存储密码的检测结果）
   */
  public getWeakStatus(): boolean {
    return this.isWeakPassword
  }

  public getISForceUpdate(): boolean {
    return this.forceUpdate
  }
  public getWeakPasswordType(): number {
    return this.weakPasswordType
  }

  /**
   * 清空已存储的密码与状态
   */
  public clear(): void {
    this.storedPassword = null
    this.isWeakPassword = false
  }

  /**
   * 实际的弱密码判断逻辑
   * 返回 true 表示弱密码
   */
  private async evaluateIsWeak(password: string, userUid: string) {
    const pwd = (password || "").trim()

    if (pwd.length === 0) return true

    const encryptKey = await authClient.login.generateEncryptKeyV2()
    const encryptedPassword = await encryptPassword(encryptKey, password)

    const result = await authClient.account.checkPassword({
      userUid,
      encryptKey,
      password: encryptedPassword,
    })

    if (result.isWeakPassword) {
      this.weakPasswordType = 1

      // type的类型： PASSWORD_EQ_ACCOUNT 与账号相同，WEAK_PASSWORD 弱密码
      if (result.type === "PASSWORD_EQ_ACCOUNT") {
        this.weakPasswordType = 2
      }

      if (result.roleConfigMap.forced_password_reset) {
        this.forceUpdate = true
      }

      return true
    }

    return false
  }

  /*
   * 打开弱密码 弹窗
   *
   */
  public async openWeakPasswordModal() {
    const isWeakPassword = await this.checkWeak()

    if (isWeakPassword) {
      const weakPasswordModal = await import("~/StateManager/Popup/processor")
      weakPasswordModal.operateWeakPasswordModal(true)
    }
  }
}

// 单例实例导出（建议优先使用该实例）
export const weakPasswordManager = WeakPasswordManager.getInstance()

export default weakPasswordManager
