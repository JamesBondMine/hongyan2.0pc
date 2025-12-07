const { app } = require("electron")
const fs = require("fs").promises
const path = require("path")

class UserConfigService {
  constructor() {
    this.configFileName = "user-config.json"
    this.configPath = path.join(app.getPath("userData"), this.configFileName)
  }

  /**
   * 读取用户配置
   * @returns {Promise<Object>} 用户配置对象
   */
  async readUserConfig() {
    try {
      // 检查文件是否存在
      await fs.access(this.configPath)

      // 读取文件内容
      const data = await fs.readFile(this.configPath, "utf8")

      // 解析 JSON
      const config = JSON.parse(data)

      return {
        success: true,
        data: config,
      }
    } catch (error) {
      // 如果文件不存在，创建默认配置文件
      if (error.code === "ENOENT") {
        try {
          // 确保目录存在
          const userDataDir = app.getPath("userData")
          await fs.mkdir(userDataDir, { recursive: true })

          // 创建默认配置文件
          const defaultConfig = {}
          await fs.writeFile(this.configPath, JSON.stringify(defaultConfig, null, 2), "utf8")

          return {
            success: true,
            data: defaultConfig,
            message: "已创建默认配置文件",
          }
        } catch (createError) {
          // 如果创建文件失败，返回失败状态
          console.error("创建默认配置文件失败:", createError.message)
          return {
            success: false,
            error: createError.message,
            message: "未读取到文件，创建文件失败",
          }
        }
      }

      // 其他错误
      return {
        success: false,
        error: error.message,
      }
    }
  }

  /**
   * 写入用户配置
   * @param {Object} config 配置对象
   * @returns {Promise<Object>} 操作结果
   */
  async writeUserConfig(config) {
    try {
      // 确保目录存在
      const userDataDir = app.getPath("userData")
      await fs.mkdir(userDataDir, { recursive: true })

      // 将配置写入文件
      await fs.writeFile(this.configPath, JSON.stringify(config, null, 2), "utf8")

      return {
        success: true,
        message: "配置保存成功",
      }
    } catch (error) {
      return {
        success: false,
        error: error.message,
      }
    }
  }

  /**
   * 更新用户配置的特定字段
   * @param {Object} updates 要更新的字段
   * @returns {Promise<Object>} 操作结果
   */
  async updateUserConfig(updates) {
    try {
      // 先读取现有配置
      const readResult = await this.readUserConfig()

      if (!readResult.success) {
        return readResult
      }

      // 合并配置
      const mergedConfig = {
        ...readResult.data,
        ...updates,
      }

      // 写入更新后的配置
      return await this.writeUserConfig(mergedConfig)
    } catch (error) {
      return {
        success: false,
        error: error.message,
      }
    }
  }

  /**
   * 删除用户配置
   * @returns {Promise<Object>} 操作结果
   */
  async deleteUserConfig() {
    try {
      await fs.unlink(this.configPath)
      return {
        success: true,
        message: "配置删除成功",
      }
    } catch (error) {
      if (error.code === "ENOENT") {
        return {
          success: true,
          message: "配置文件不存在",
        }
      }

      return {
        success: false,
        error: error.message,
      }
    }
  }

  /**
   * 获取配置文件路径
   * @returns {string} 配置文件路径
   */
  getConfigPath() {
    return this.configPath
  }
}

module.exports = UserConfigService
