/**
 * 用户配置服务测试文件
 * 用于验证用户配置服务的功能是否正常
 */

const UserConfigService = require("./index.cjs")

async function testUserConfigService() {
  console.log("开始测试用户配置服务...")

  const userConfigService = new UserConfigService()

  try {
    // 测试 1: 写入配置
    console.log("\n1. 测试写入配置...")
    const testConfig = {
      theme: "dark",
      language: "zh-CN",
      version: "1.0.0",
      settings: {
        notifications: true,
        autoStart: false,
        windowSize: {
          width: 1200,
          height: 800,
        },
      },
    }

    const writeResult = await userConfigService.writeUserConfig(testConfig)
    console.log("写入结果:", writeResult)

    if (!writeResult.success) {
      throw new Error(`写入失败: ${writeResult.error}`)
    }

    // 测试 2: 读取配置
    console.log("\n2. 测试读取配置...")
    const readResult = await userConfigService.readUserConfig()
    console.log("读取结果:", readResult)

    if (!readResult.success) {
      throw new Error(`读取失败: ${readResult.error}`)
    }

    // 验证数据一致性
    if (JSON.stringify(readResult.data) !== JSON.stringify(testConfig)) {
      throw new Error("读取的数据与写入的数据不一致")
    }

    // 测试 3: 更新配置
    console.log("\n3. 测试更新配置...")
    const updateResult = await userConfigService.updateUserConfig({
      theme: "light",
      "settings.notifications": false,
      newField: "test",
    })
    console.log("更新结果:", updateResult)

    if (!updateResult.success) {
      throw new Error(`更新失败: ${updateResult.error}`)
    }

    // 测试 4: 验证更新后的配置
    console.log("\n4. 验证更新后的配置...")
    const updatedReadResult = await userConfigService.readUserConfig()
    console.log("更新后读取结果:", updatedReadResult)

    if (!updatedReadResult.success) {
      throw new Error(`读取更新后配置失败: ${updatedReadResult.error}`)
    }

    // 验证更新是否生效
    const updatedConfig = updatedReadResult.data
    if (updatedConfig.theme !== "light") {
      throw new Error("主题更新失败")
    }
    if (updatedConfig.settings.notifications !== false) {
      throw new Error("通知设置更新失败")
    }
    if (updatedConfig.newField !== "test") {
      throw new Error("新字段添加失败")
    }

    // 测试 5: 获取配置文件路径
    console.log("\n5. 测试获取配置文件路径...")
    const configPath = userConfigService.getConfigPath()
    console.log("配置文件路径:", configPath)

    // 测试 6: 删除配置
    console.log("\n6. 测试删除配置...")
    const deleteResult = await userConfigService.deleteUserConfig()
    console.log("删除结果:", deleteResult)

    if (!deleteResult.success) {
      throw new Error(`删除失败: ${deleteResult.error}`)
    }

    // 测试 7: 验证删除后读取
    console.log("\n7. 验证删除后读取...")
    const afterDeleteResult = await userConfigService.readUserConfig()
    console.log("删除后读取结果:", afterDeleteResult)

    if (!afterDeleteResult.success) {
      throw new Error(`删除后读取失败: ${afterDeleteResult.error}`)
    }

    // 删除后应该返回空对象
    if (Object.keys(afterDeleteResult.data).length !== 0) {
      throw new Error("删除后配置不为空")
    }

    console.log("\n✅ 所有测试通过！用户配置服务工作正常。")
  } catch (error) {
    console.error("\n❌ 测试失败:", error.message)
    console.error("错误详情:", error)
  }
}

// 如果直接运行此文件，执行测试
if (require.main === module) {
  testUserConfigService()
}

module.exports = {
  testUserConfigService,
}
