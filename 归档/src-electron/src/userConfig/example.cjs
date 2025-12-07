/**
 * 用户配置服务使用示例
 * 这个文件展示了如何在渲染进程中使用用户配置 API
 */

// 在渲染进程中的使用示例：

// 1. 读取用户配置
async function readUserConfig() {
  try {
    const result = await window.__ELECTRON_CONTEXT_USER_CONFIG__.readUserConfig()
    if (result.success) {
      console.log("用户配置:", result.data)
      return result.data
    } else {
      console.error("读取配置失败:", result.error)
      return null
    }
  } catch (error) {
    console.error("读取配置时发生错误:", error)
    return null
  }
}

// 2. 写入用户配置
async function writeUserConfig(config) {
  try {
    const result = await window.__ELECTRON_CONTEXT_USER_CONFIG__.writeUserConfig(config)
    if (result.success) {
      console.log("配置保存成功:", result.message)
      return true
    } else {
      console.error("保存配置失败:", result.error)
      return false
    }
  } catch (error) {
    console.error("保存配置时发生错误:", error)
    return false
  }
}

// 3. 更新用户配置的特定字段
async function updateUserConfig(updates) {
  try {
    const result = await window.__ELECTRON_CONTEXT_USER_CONFIG__.updateUserConfig(updates)
    if (result.success) {
      console.log("配置更新成功:", result.message)
      return true
    } else {
      console.error("更新配置失败:", result.error)
      return false
    }
  } catch (error) {
    console.error("更新配置时发生错误:", error)
    return false
  }
}

// 4. 删除用户配置
async function deleteUserConfig() {
  try {
    const result = await window.__ELECTRON_CONTEXT_USER_CONFIG__.deleteUserConfig()
    if (result.success) {
      console.log("配置删除成功:", result.message)
      return true
    } else {
      console.error("删除配置失败:", result.error)
      return false
    }
  } catch (error) {
    console.error("删除配置时发生错误:", error)
    return false
  }
}

// 5. 获取配置文件路径
async function getUserConfigPath() {
  try {
    const result = await window.__ELECTRON_CONTEXT_USER_CONFIG__.getUserConfigPath()
    if (result.success) {
      console.log("配置文件路径:", result.data.path)
      return result.data.path
    } else {
      console.error("获取路径失败:", result.error)
      return null
    }
  } catch (error) {
    console.error("获取路径时发生错误:", error)
    return null
  }
}

// 使用示例
async function example() {
  // 示例配置数据
  const exampleConfig = {
    theme: "dark",
    language: "zh-CN",
    notifications: {
      enabled: true,
      sound: true,
      desktop: true,
    },
    window: {
      width: 1200,
      height: 800,
      maximized: false,
    },
    shortcuts: {
      toggleWindow: "CmdOrCtrl+Shift+Z",
      newMessage: "CmdOrCtrl+N",
    },
  }

  // 1. 写入配置
  console.log("写入示例配置...")
  await writeUserConfig(exampleConfig)

  // 2. 读取配置
  console.log("读取配置...")
  const config = await readUserConfig()
  console.log("当前配置:", config)

  // 3. 更新部分配置
  console.log("更新主题配置...")
  await updateUserConfig({
    theme: "light",
    "notifications.sound": false,
  })

  // 4. 再次读取配置查看更新结果
  console.log("读取更新后的配置...")
  const updatedConfig = await readUserConfig()
  console.log("更新后的配置:", updatedConfig)

  // 5. 获取配置文件路径
  const configPath = await getUserConfigPath()
  console.log("配置文件位置:", configPath)
}

// 导出函数供其他模块使用
module.exports = {
  readUserConfig,
  writeUserConfig,
  updateUserConfig,
  deleteUserConfig,
  getUserConfigPath,
  example,
}
