const { DataTypes } = require("sequelize")

class Service {
  #name = "loginAndUserConfigDB"
  #localDB
  constructor(localDB) {
    this.#localDB = localDB.define(this.#name, {
      loginNetwork: {
        // 设置登陆的网络
        type: DataTypes.STRING,
        allowNull: false,
        // unique: true,
      },
      loginType: {
        // 登陆方式
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      loginAccount: {
        // 登陆账户
        type: DataTypes.STRING,
        allowNull: false,
      },
      password: {
        type: DataTypes.STRING,
      },
      deleteTableUnique: {
        type: DataTypes.STRING,
      },
      myDate: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
    })
    this.#sync()
  }

  async #sync() {
    await this.#localDB.sync()
  }

  async add(data) {
    try {
      const { loginAccount, loginNetwork, ...res } = data

      const currentDialog = await this.#localDB.findOne({ where: { loginAccount, loginNetwork } })

      if (currentDialog) {
        const require = await currentDialog.update({ ...res, myDate: new Date() })

        return require.toJSON()
      }

      const require = await this.#localDB.create(data, { ignoreDuplicates: true })

      return require.toJSON()
    } catch (e) {
      return { message: "失败", success: false }
    }
  }

  async getOne(loginNetwork) {
    try {
      const require = await this.#localDB.findOne({ where: { loginNetwork } })
      return require.toJSON()
    } catch (e) {
      return undefined
    }
  }

  async getAll(where) {
    try {
      const require = await this.#localDB.findAll({ where })

      return require.map((item) => item.toJSON())
    } catch (e) {
      return undefined
    }
  }

  // 删除登录记录用户
  async delete(where) {
    try {
      return await this.#localDB.destroy({ where })
    } catch (e) {
      return undefined
    }
  }

  // 查询最近一次变更的
  async getLatest() {
    try {
      const require = await this.#localDB.findOne({
        order: [["updatedAt", "DESC"]],
        limit: 1,
      })

      return require.toJSON()
    } catch (e) {
      return undefined
    }
  }

  async drop() {
    try {
      await this.#localDB.drop()
      return { message: "success", success: true }
    } catch (e) {
      return { message: e.message, success: false }
    }
  }
}

module.exports = { Service }
