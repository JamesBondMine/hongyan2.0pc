const { join } = require("path")

const { app } = require("electron")
const { Sequelize } = require("sequelize")
const { migrationsUp } = require("./migrations.cjs")

const { Controller: CurrentUserConfigController } = require("./currentUserConfig/controller.cjs")
const { Controller } = require("./loginAndUserConfig/controller.cjs")
const { Controller: SystemConfigController } = require("./systemConfig/controller.cjs")
const { Controller: SensitiveController } = require("./sensitive/controller.cjs")
const { TranslateConfigController } = require("./translationConversationConfig/translateConfigController.cjs")
const { Controller: UsersController } = require("./users/controller.cjs")
const { Controller: InvitationsController } = require("./invitations/controller.cjs")
const { Controller: ConversationsController } = require("./conversations/controller.cjs")
const { Controller: GroupChatsController } = require("./groupChats/controller.cjs")
const { Controller: GroupChatMembersController } = require("./groupChatMembers/controller.cjs")
const { Controller: MessagesController } = require("./messages/controller.cjs")
const { Controller: SyncTimeController } = require("./syncTime/controller.cjs")
const { Controller: ConversationReadController } = require("./conversationRead/controller.cjs")
const { Controller: QueueTaskController } = require("./queueTask/controller.cjs")
const { Controller: FriendGroupsController } = require("./friendGroups/controller.cjs")

// 本地数据库的创建，各表的注册
class CurrentUserLocalDB {
  #sequelizeDB

  // 翻译配置
  translateConfigDB
  // 敏感词
  sensitiveController
  // 用户好友
  usersController
  // 用户邀请
  invitationsController
  // 用户群聊
  groupChatsController
  // 群成员
  groupChatMembersController
  // 会话列表
  conversationsController
  // 会话队列任务列表
  conversationTaskController
  // 消息表
  messagesController
  // 数据更新时间表
  syncTimeController
  // 队列任务列表
  queueTaskController
  // 好友分组
  friendGroupsController

  // 企业号+用户id,来设置，数据库的唯一性
  constructor(name) {
    if (name) {
      const past = join(app.getPath("userData"), `${name}.db`)

      // 初始化数据库
      // this.#sequelizeDB = new Sequelize(null, null, dbSecret, {
      //   dialect: "sqlite", // 数据库类型
      //   storage: past, // 数据库文件
      //   logging: false, // 记录日志
      //   // define: {
      //   //   timestamps: false, // 是否自动向表中添加createdAt(创建时间)和updatedAt(更新时间)字段
      //   // },
      //   // dialectModulePath: "@journeyapps/sqlcipher",
      // })
      // // 设置连接方式和密码
      // this.#sequelizeDB.query("PRAGMA cipher_compatibility = 4")
      // this.#sequelizeDB.query(`PRAGMA key = ${dbSecret}`)

      // 初始化数据库
      this.#sequelizeDB = new Sequelize({
        dialect: "sqlite", // 数据库类型
        storage: past, // 数据库文件
        logging: false, // 记录日志
      })

      // 注册翻译配置表
      this.translateConfigDB = new TranslateConfigController(this.#sequelizeDB)
      this.sensitiveController = new SensitiveController(this.#sequelizeDB)
      // 注册用户好友
      this.usersController = new UsersController(this.#sequelizeDB)
      // 注册用户邀请
      this.invitationsController = new InvitationsController(this.#sequelizeDB)
      // 注册用户群聊
      this.groupChatsController = new GroupChatsController(this.#sequelizeDB)
      // 注册群成员
      this.groupChatMembersController = new GroupChatMembersController(this.#sequelizeDB)
      // 注册数据更新时间
      this.syncTimeController = new SyncTimeController(this.#sequelizeDB)
      this.conversationsController = new ConversationsController(this.#sequelizeDB)
      this.messagesController = new MessagesController(this.#sequelizeDB)
      // 注册会话已读时间
      this.conversationReadController = new ConversationReadController(this.#sequelizeDB)
      // 注册队列任务列表
      this.queueTaskController = new QueueTaskController(this.#sequelizeDB)
      // 注册好友分组
      this.friendGroupsController = new FriendGroupsController(this.#sequelizeDB)

      // 执行数据库迁移
      migrationsUp(this.#sequelizeDB, "migrations/user/*.cjs")
    }
  }

  // 清空本地缓存
  async clearLocalDBCache() {
    try {
      await this.#sequelizeDB.drop()

      return { message: "清空本地缓存成功", success: true }
    } catch (e) {
      return { message: `清空本地缓存失败：${e.message}`, success: false }
    }
  }

  // 关闭数据库连接
  async closeLocalDBConnection() {
    try {
      await this.#sequelizeDB.close()

      return { message: "数据库连接已关闭", success: true }
    } catch (e) {
      return { message: `数据库连接关闭失败：${e.message}`, success: false }
    }
  }
}

// 本地数据库的触发，以及对外输出
class LocalDB {
  db
  loginAndUserConfig
  currentUserConfigController
  systemConfigController
  #sequelizeDB

  init(name) {
    if (name) {
      this.db = new CurrentUserLocalDB(name)
    }
  }

  currentLoginUserConfigDBInit() {
    const past = join(app.getPath("userData"), "loginAndUserConfig.db")

    // 初始化数据库
    // this.#sequelizeDB = new Sequelize(null, null, dbSecret, {
    //   dialect: "sqlite", // 数据库类型
    //   storage: past, // 数据库文件
    //   logging: false, // 记录日志
    //   dialectModulePath: "@journeyapps/sqlcipher",
    // })
    // // 设置连接方式和密码
    // this.#sequelizeDB.query("PRAGMA cipher_compatibility = 4")
    // this.#sequelizeDB.query(`PRAGMA key = ${dbSecret}`)

    // 初始化数据库
    this.#sequelizeDB = new Sequelize({
      dialect: "sqlite", // 数据库类型
      storage: past, // 数据库文件
      logging: false, // 记录日志
    })

    this.loginAndUserConfig = new Controller(this.#sequelizeDB)
    this.currentUserConfigController = new CurrentUserConfigController(this.#sequelizeDB)
    // 通用配置项本地存储
    this.systemConfigController = new SystemConfigController(this.#sequelizeDB)

    // 执行数据库迁移
    migrationsUp(this.#sequelizeDB, "migrations/login-user/*.cjs")
  }

  async clearLoginAndUserDBCache() {
    try {
      await this.#sequelizeDB.drop()

      return { message: "清空loginAndUser本地缓存成功", success: true }
    } catch (e) {
      return { message: `清空loginAndUser本地缓存失败：${e.message}`, success: false }
    }
  }
}

const localDB = new LocalDB()

module.exports = { localDB }
