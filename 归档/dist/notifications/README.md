# 通知模块使用说明

## 概述

通知模块将 `node-notifier` 功能进行了封装，提供了更简洁的 API 接口。

## 文件结构

```
notifications/
├── index.cjs          # 主入口文件
├── notifier.cjs       # 通知功能实现
└── README.md          # 使用说明
```

## 功能特性

- ✅ 跨平台支持 (Windows, macOS, Linux)
- ✅ 自动图标路径处理
- ✅ 点击通知激活窗口
- ✅ 多种通知类型支持
- ✅ 简化的 API 接口

## API 接口

### 初始化

```javascript
const { initNotifier } = require("./notifications/index.cjs")

// 在窗口创建完成后初始化
initNotifier(mainWindow)
```

### 发送通知

#### 基础通知

```javascript
const { sendNotification } = require("./notifications/index.cjs")

sendNotification({
  title: "通知标题",
  content: "通知内容",
})
```

#### 完整参数

```javascript
sendNotification({
  title: "通知标题",
  content: "通知内容",
  icon: "/path/to/icon.png", // 可选，自定义图标
  sound: "Funk", // 可选，通知声音
  wait: false, // 可选，是否等待用户响应
  timeout: 1500, // 可选，超时时间(毫秒)
  appID: "YourAppName", // 可选，应用ID
})
```

#### 快捷方法

```javascript
const { sendSimpleNotification, sendMessageNotification } = require("./notifications/index.cjs")

// 简单通知
sendSimpleNotification("标题", "内容")

// 消息通知
sendMessageNotification("发送者", "消息内容")
```

### 关闭通知

```javascript
const { closeNotification } = require("./notifications/index.cjs")

closeNotification()
```

## 使用示例

### 在 IPC 通信中使用

```javascript
// 在 index.cjs 中
ipcMain.on("notifier", (event, { title, content }) => {
  sendNotification({
    title: title,
    content: content,
  })
})
```

### 发送消息通知

```javascript
// 新消息提醒
sendMessageNotification("张三", "你好，在吗？")
```

### 自定义通知

```javascript
// 自定义图标和声音
sendNotification({
  title: "文件上传完成",
  content: "test.jpg 已成功上传",
  icon: "/path/to/success-icon.png",
  sound: "Glass",
  timeout: 3000,
})
```

## 注意事项

1. 必须先调用 `initNotifier()` 初始化通知器
2. 通知器会自动处理不同平台的图标路径
3. 点击通知会自动激活主窗口
4. 支持自定义通知样式和声音

## 平台兼容性

- **Windows**: 使用 Windows 通知中心
- **macOS**: 使用 macOS 通知中心
- **Linux**: 使用 libnotify

## 错误处理

如果通知器未初始化，会输出警告信息但不会抛出错误，确保应用稳定性。
