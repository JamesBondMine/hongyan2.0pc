const { ipcMain } = require("electron")
const UserConfigService = require("./index.cjs")

// 创建用户配置服务实例
const userConfigService = new UserConfigService()

/**
 * 注册用户配置相关的 IPC 处理函数
 */
function registerUserConfigHandlers() {
  // 读取用户配置
  ipcMain.handle("readUserConfig", async (event) => {
    try {
      return await userConfigService.readUserConfig()
    } catch (error) {
      return {
        success: false,
        error: error.message,
      }
    }
  })

  // 写入用户配置
  ipcMain.handle("writeUserConfig", async (event, config) => {
    try {
      return await userConfigService.writeUserConfig(config)
    } catch (error) {
      return {
        success: false,
        error: error.message,
      }
    }
  })

  // 更新用户配置
  ipcMain.handle("updateUserConfig", async (event, updates) => {
    try {
      return await userConfigService.updateUserConfig(updates)
    } catch (error) {
      return {
        success: false,
        error: error.message,
      }
    }
  })

  // 删除用户配置
  ipcMain.handle("deleteUserConfig", async (event) => {
    try {
      return await userConfigService.deleteUserConfig()
    } catch (error) {
      return {
        success: false,
        error: error.message,
      }
    }
  })

  // 获取配置文件路径
  ipcMain.handle("getUserConfigPath", async (event) => {
    try {
      return {
        success: true,
        path: userConfigService.getConfigPath(),
      }
    } catch (error) {
      return {
        success: false,
        error: error.message,
      }
    }
  })
}

module.exports = {
  registerUserConfigHandlers,
}
