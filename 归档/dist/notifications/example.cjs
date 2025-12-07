/**
 * 通知模块使用示例
 *
 * 这个文件展示了如何使用通知模块的各种功能
 */

const {
  initNotifier,
  sendNotification,
  sendSimpleNotification,
  sendMessageNotification,
  closeNotification,
} = require("./index.cjs")

// 示例：初始化通知器
function initNotificationExample(mainWindow) {
  console.log("初始化通知器...")
  initNotifier(mainWindow)
}

// 示例：发送基础通知
function basicNotificationExample() {
  console.log("发送基础通知...")
  sendNotification({
    title: "基础通知",
    content: "这是一个基础通知示例",
  })
}

// 示例：发送自定义通知
function customNotificationExample() {
  console.log("发送自定义通知...")
  sendNotification({
    title: "自定义通知",
    content: "这是一个自定义通知，包含特殊设置",
    sound: "Glass",
    timeout: 5000,
    wait: false,
  })
}

// 示例：使用快捷方法
function shortcutMethodsExample() {
  console.log("使用快捷方法发送通知...")

  // 简单通知
  sendSimpleNotification("快捷通知", "使用 sendSimpleNotification 方法")

  // 消息通知
  sendMessageNotification("李四", "收到新消息：你好！")
}

// 示例：发送不同类型的通知
function differentNotificationTypesExample() {
  console.log("发送不同类型的通知...")

  // 成功通知
  sendNotification({
    title: "✅ 操作成功",
    content: "文件已成功上传到服务器",
    sound: "Glass",
    timeout: 3000,
  })

  // 错误通知
  setTimeout(() => {
    sendNotification({
      title: "❌ 操作失败",
      content: "网络连接失败，请检查网络设置",
      sound: "Basso",
      timeout: 4000,
    })
  }, 3500)

  // 警告通知
  setTimeout(() => {
    sendNotification({
      title: "⚠️ 警告提醒",
      content: "磁盘空间不足，请及时清理",
      sound: "Sosumi",
      timeout: 3500,
    })
  }, 8000)
}

// 示例：模拟消息通知场景
function messageNotificationExample() {
  console.log("模拟消息通知场景...")

  const messages = [
    { sender: "张三", content: "你好，在吗？" },
    { sender: "李四", content: "项目进度如何？" },
    { sender: "王五", content: "明天开会别忘了" },
  ]

  messages.forEach((msg, index) => {
    setTimeout(() => {
      sendMessageNotification(msg.sender, msg.content)
    }, index * 2000) // 每2秒发送一条
  })
}

// 示例：关闭通知
function closeNotificationExample() {
  console.log("关闭所有通知...")
  closeNotification()
}

// 导出示例函数
module.exports = {
  initNotificationExample,
  basicNotificationExample,
  customNotificationExample,
  shortcutMethodsExample,
  differentNotificationTypesExample,
  messageNotificationExample,
  closeNotificationExample,
}

// 如果直接运行此文件，执行示例
if (require.main === module) {
  console.log("=== 通知模块使用示例 ===")

  // 注意：在实际使用中，需要先有主窗口实例
  // 这里只是展示 API 的使用方法

  console.log("1. 基础通知示例")
  basicNotificationExample()

  console.log("2. 快捷方法示例")
  shortcutMethodsExample()

  console.log("3. 自定义通知示例")
  customNotificationExample()

  console.log("4. 不同类型通知示例")
  differentNotificationTypesExample()

  console.log("5. 消息通知场景示例")
  messageNotificationExample()
}
