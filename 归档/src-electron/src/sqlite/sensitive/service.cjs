const { DataTypes, Op } = require("sequelize")

class Service {
  #name = "sensitiveDB"
  #localDB
  constructor(localDB) {
    this.#localDB = localDB.define(
      this.#name,
      {
        id: {
          type: DataTypes.STRING,
          allowNull: false,
          primaryKey: true,
        },
        // 敏感词内容
        wordText: {
          type: DataTypes.STRING,
          allowNull: false,
        },

        // 敏感词状态， 正常情况下为0， 其他值在写入过程中会被筛选出来，进行本地删除
        status: {
          type: DataTypes.INTEGER,
          allowNull: false,
        },
        sceneType: {
          type: DataTypes.INTEGER,
          allowNull: false,
        },
        filterType: {
          type: DataTypes.INTEGER,
          allowNull: false,
        },
        updateTime: {
          type: DataTypes.STRING,
          allowNull: false,
        },
      },
      { primaryKey: true },
    )
    this.#sync()
  }

  async #sync() {
    await this.#localDB.sync()
  }

  // 会忽略掉重复掉
  async addMany(data) {
    try {
      const require = await this.#localDB.bulkCreate(data, { ignoreDuplicates: true })

      return { message: "成功", success: true, data: require.length }
    } catch (e) {
      return { message: "失败", success: false }
    }
  }

  async updateMany(data) {
    try {
      const require = await this.#localDB.bulkCreate(data, {
        updateOnDuplicate: ["wordText", "status", "sceneType", "filterType", "updateTime"],
      })

      return { message: "成功", success: true, data: require.length }
    } catch (e) {
      return { message: "失败", success: false }
    }
  }

  // 查询全部数据，
  async getAll() {
    try {
      const require = await this.#localDB.findAll()

      return require.map((item) => item.toJSON())
    } catch (e) {
      return undefined
    }
  }
  // 批量删除
  async deleteMany(data) {
    try {
      return await this.#localDB.destroy({
        where: {
          id: {
            [Op.in]: data,
          },
        },
      })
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
}

module.exports = { Service }
