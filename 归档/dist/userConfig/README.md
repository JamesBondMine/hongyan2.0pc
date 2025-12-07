# 用户配置服务

这个模块提供了在 userData 目录下存储和读取用户配置 JSON 文件的功能。

## 功能特性

- ✅ 在 userData 目录下创建 `user-config.json` 文件
- ✅ 支持读取、写入、更新和删除用户配置
- ✅ 自动创建目录结构
- ✅ 错误处理和异常捕获
- ✅ TypeScript 类型支持
- ✅ 在渲染进程中安全使用

## 文件结构

```
src-electron/src/userConfig/
├── index.cjs          # 用户配置服务核心类
├── controller.cjs     # IPC 控制器
├── example.cjs        # 使用示例
└── README.md          # 说明文档
```

## API 接口

### 在渲染进程中使用

通过 `window.__ELECTRON_CONTEXT_USER_CONFIG__` 访问以下方法：

#### 1. readUserConfig()

读取用户配置

```javascript
const result = await window.__ELECTRON_CONTEXT_USER_CONFIG__.readUserConfig()
if (result.success) {
  console.log("配置数据:", result.data)
} else {
  console.error("读取失败:", result.error)
}
```

#### 2. writeUserConfig(config)

写入完整的用户配置

```javascript
const config = {
  theme: "dark",
  language: "zh-CN",
  notifications: {
    enabled: true,
    sound: true,
  },
}

const result = await window.__ELECTRON_CONTEXT_USER_CONFIG__.writeUserConfig(config)
if (result.success) {
  console.log("保存成功:", result.message)
}
```

#### 3. updateUserConfig(updates)

更新配置的特定字段

```javascript
const updates = {
  theme: "light",
  "notifications.sound": false,
}

const result = await window.__ELECTRON_CONTEXT_USER_CONFIG__.updateUserConfig(updates)
if (result.success) {
  console.log("更新成功:", result.message)
}
```

#### 4. deleteUserConfig()

删除用户配置文件

```javascript
const result = await window.__ELECTRON_CONTEXT_USER_CONFIG__.deleteUserConfig()
if (result.success) {
  console.log("删除成功:", result.message)
}
```

#### 5. getUserConfigPath()

获取配置文件路径

```javascript
const result = await window.__ELECTRON_CONTEXT_USER_CONFIG__.getUserConfigPath()
if (result.success) {
  console.log("配置文件路径:", result.data.path)
}
```

## 返回数据格式

所有 API 都返回统一的数据格式：

```typescript
type UserConfigResult<T = any> = {
  success: boolean // 操作是否成功
  data?: T // 成功时返回的数据
  error?: string // 失败时的错误信息
  message?: string // 成功时的消息
}
```

## 配置文件位置

配置文件存储在以下位置：

- **Windows**: `%APPDATA%/zero-im/user-config.json`
- **macOS**: `~/Library/Application Support/zero-im/user-config.json`
- **Linux**: `~/.config/zero-im/user-config.json`

## 使用示例

```javascript
// 初始化配置
async function initUserConfig() {
  try {
    // 读取现有配置
    const result = await window.__ELECTRON_CONTEXT_USER_CONFIG__.readUserConfig()

    if (result.success) {
      // 如果配置文件存在，使用现有配置
      const config = result.data
      console.log("加载用户配置:", config)
      return config
    } else {
      // 如果配置文件不存在，创建默认配置
      const defaultConfig = {
        theme: "system",
        language: "zh-CN",
        notifications: {
          enabled: true,
          sound: true,
          desktop: true,
        },
      }

      await window.__ELECTRON_CONTEXT_USER_CONFIG__.writeUserConfig(defaultConfig)
      console.log("创建默认配置")
      return defaultConfig
    }
  } catch (error) {
    console.error("初始化用户配置失败:", error)
    return null
  }
}

// 更新主题设置
async function updateTheme(theme) {
  const result = await window.__ELECTRON_CONTEXT_USER_CONFIG__.updateUserConfig({
    theme: theme,
  })

  if (result.success) {
    console.log("主题更新成功")
    return true
  } else {
    console.error("主题更新失败:", result.error)
    return false
  }
}
```

## 注意事项

1. **异步操作**: 所有 API 都是异步的，需要使用 `await` 或 `.then()` 处理
2. **错误处理**: 建议始终检查返回结果的 `success` 字段
3. **数据格式**: 配置数据会被序列化为 JSON 格式存储
4. **文件权限**: 确保应用有写入 userData 目录的权限
5. **并发安全**: 服务内部处理了文件读写的并发问题

## 集成说明

该服务已经集成到主进程中，无需额外配置。在渲染进程中可以直接使用 `window.__ELECTRON_CONTEXT_USER_CONFIG__` 访问所有功能。
