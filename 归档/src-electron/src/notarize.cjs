const { notarize } = require("@electron/notarize")
const { logInfo } = require("./logger/index.cjs")

exports.default = async function notarizing(context) {
  const { electronPlatformName, appOutDir } = context

  logInfo("[electronPlatformName]", JSON.stringify(electronPlatformName))

  if (electronPlatformName !== "darwin") {
    return
  }

  try {
    const appName = context.packager.appInfo.productFilename

    const notarizeResult = await notarize({
      appBundleId: "com.zhuqingting.im",
      appPath: `${appOutDir}/${appName}.app`,
      appleId: "mq0201wm21@163.com",
      appleIdPassword: "wrwg-twur-jumz-hase",
      teamId: "A8JJ28CX2A",
      logger: console, // 将日志输出到控制台
      timeout: 1800000, // 设置超时时间为 毫秒，即 20 分钟
    })

    // 如果 notarizeResult 返回了内容则表示公证失败
    logInfo("[notarizeResult]", JSON.stringify(notarizeResult))

    return notarizeResult
  } catch (error) {
    console.error("Notarization failed:", error)
    if (error.response) {
      console.error("Response data:", error.response.data)
    }
  }
}
