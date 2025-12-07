const { DataTypes } = require("sequelize")

// 翻译配置数据库底层

class TranslateConfigService {
  #name = "translateConfigDB"
  #localDB
  constructor(localDB) {
    // 先要定义数据库模型
    this.#localDB = localDB.define(
      this.#name,
      {
        dialogId: {
          // 会话的 targetId
          type: DataTypes.STRING,
          allowNull: false,
          unique: true,
        },
        channel: DataTypes.STRING, // 通道
        targetLang: DataTypes.STRING, // 语种
        translateSwitch: DataTypes.BOOLEAN, // 是否开启自动翻译
      },
      { timestamps: false },
    )
    this.#sync()
  }

  async #sync() {
    await this.#localDB.sync()
  }

  // 可以添加，也可以更新，通过dialogId唯一性来判断
  async addOne(data) {
    try {
      const { dialogId, ...res } = data

      const currentDialog = await this.#localDB.findOne({ where: { dialogId } })

      if (currentDialog) {
        const require = await currentDialog.update(res)

        return require.toJSON()
      }

      const require = await this.#localDB.create(data)

      return require.toJSON()
    } catch (e) {
      return { message: "失败", success: false }
    }
  }

  async getOne(dialogId) {
    try {
      const require = await this.#localDB.findOne({ where: { dialogId } })

      return require.toJSON()
    } catch (e) {
      return undefined
    }
  }
}

module.exports = { TranslateConfigService }
