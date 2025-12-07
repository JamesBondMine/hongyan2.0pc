class BaseService {
  #baseModel

  constructor(localDB, name, fields) {
    this.#baseModel = localDB.define(name, fields)
    this.#sync()
  }

  async #sync() {
    await this.#baseModel.sync()
  }

  _getBaseModel() {
    return this.#baseModel
  }

  // 插入更新一条数据
  async upsertOne(data, primaryKey) {
    try {
      // 检查 data 是否包含主键的值
      const hasAllPrimaryKeys = primaryKey.every((key) => key in data)

      if (hasAllPrimaryKeys) {
        const where = {}

        primaryKey.forEach((key) => {
          where[key] = data[key]
        })

        const currentRes = await this.#baseModel.findOne({ where })

        if (currentRes) {
          // 如果记录存在，更新数据
          const res = await currentRes.update(data)

          return { message: "更新成功", success: true, data: res.toJSON() }
        }
      }

      // 如果主键不存在，或记录未找到，插入新数据
      const res = await this.#baseModel.create(data)

      return { message: "插入成功", success: true, data: res.toJSON() }
    } catch (e) {
      console.log(e.message)
      return { message: `插入或更新失败：${e.message}`, success: false }
    }
  }

  // 批量添加，忽略重复
  async addMany(data) {
    try {
      const res = await this.#baseModel.bulkCreate(data, { ignoreDuplicates: true })

      return { message: "批量添加成功", success: true, data: res.length }
    } catch (e) {
      console.log(e.message)
      return { message: `批量添加失败：${e.message}`, success: false }
    }
  }

  // 批量更新
  async updateMany(data, updateFields) {
    try {
      const res = await this.#baseModel.bulkCreate(data, {
        updateOnDuplicate: updateFields,
      })

      return { message: "批量更新成功", success: true, data: res.length }
    } catch (e) {
      console.log(e.message)
      return { message: `批量更新失败：${e.message}`, success: false }
    }
  }

  // 批量更新某字段
  async updateManyFields(data, where) {
    try {
      const res = await this.#baseModel.update(data, { where })

      return { message: "批量更新字段成功", success: true, data: res.length }
    } catch (e) {
      console.log(e.message)
      return { message: `批量更新字段失败：${e.message}`, success: false }
    }
  }

  // 查询单个数据
  async getOne(where, order) {
    try {
      const res = await this.#baseModel.findOne({ where, order })

      if (res) return res.toJSON()

      return undefined
    } catch (e) {
      console.log(e.message)
      return undefined
    }
  }

  // 查询单个数据
  async getOneByParams(params) {
    try {
      const res = await this.#baseModel.findOne(params)

      if (res) return res.toJSON()

      return undefined
    } catch (e) {
      console.log(e.message)
      return undefined
    }
  }

  // 查询全部数据
  async getAll(where, limit, order, include) {
    try {
      const res = await this.#baseModel.findAll({ where, limit, order, include })

      if (res) return res.map((item) => item.toJSON())

      return undefined
    } catch (e) {
      console.log(e.message)
      return undefined
    }
  }

  async getAllParams(params) {
    try {
      const res = await this.#baseModel.findAll(params)

      if (res) return res.map((item) => item.toJSON())

      return undefined
    } catch (e) {
      console.log(e.message)
      return undefined
    }
  }

  async findAndCountAll(params) {
    try {
      const { rows = [], count } = await this.#baseModel.findAndCountAll(params)

      return {
        data: rows.map((item) => item.toJSON()),
        total: count,
      }
    } catch (e) {
      console.log(e.message)
      return {
        data: [],
        total: 0,
      }
    }
  }

  // 查询最近一次变更时间
  async getLatest(where) {
    try {
      return await this.getOne(where, [["updatedAt", "DESC"]])
    } catch (e) {
      console.log(e.message)
      return undefined
    }
  }

  // 批量删除
  async deleteMany(where) {
    try {
      const res = await this.#baseModel.destroy({ where })

      return { message: `批量删除成功`, success: true, data: res.length }
    } catch (e) {
      console.log("批量删除", e)
      return { message: `批量删除失败：${e.message}`, success: false }
    }
  }

  // 清空数据
  async deleteAll() {
    try {
      const res = await this.#baseModel.destroy({ where: {}, truncate: true })

      return { message: `清空数据成功`, success: true, data: res.length }
    } catch (e) {
      console.log(e.message)
      return { message: `清空数据失败：${e.message}`, success: false }
    }
  }

  // 统计数据
  async countNum(where) {
    try {
      return await this.#baseModel.count({ where })
    } catch (e) {
      console.log(e.message)
      return 0
    }
  }

  // 删除当前表
  async dropTable() {
    try {
      await this.#baseModel.drop()

      return { message: `表重置成功`, success: true }
    } catch (e) {
      console.log(e.message)
      return { message: e.message, success: false }
    }
  }
}

module.exports = { BaseService }
