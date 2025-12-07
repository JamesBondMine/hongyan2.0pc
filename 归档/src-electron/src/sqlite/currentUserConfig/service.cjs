const { DataTypes } = require("sequelize")

class Service {
  #name = "currentUserConfig"
  #localDB
  constructor(localDB) {
    this.#localDB = localDB.define(this.#name, {
      userId: {
        type: DataTypes.STRING,
        allowNull: false,
        unique: true,
      },
      winShowHideHotkey: DataTypes.STRING, // 窗口显示隐藏快捷键
      systemNotification: {
        // 系统通知
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false,
      },
    })
    this.#sync()
  }

  async #sync() {
    await this.#localDB.sync()
  }

  async add(data) {
    try {
      const { userId, ...res } = data

      const currentItemData = await this.#localDB.findOne({ where: { userId } })

      if (currentItemData) {
        const require = await currentItemData.update({ ...currentItemData.toJSON(), ...res })

        return require.toJSON()
      }

      const require = await this.#localDB.create(data)

      return require.toJSON()
    } catch (e) {
      return { message: "保存失败", success: false }
    }
  }

  async getOne(userId) {
    try {
      const require = await this.#localDB.findOne({ where: { userId } })
      return require.toJSON()
    } catch (e) {
      return undefined
    }
  }
}

module.exports = { Service }
