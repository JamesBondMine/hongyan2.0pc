const { Service } = require("./service.cjs")

class Controller {
  #service

  constructor(localDB) {
    this.#service = new Service(localDB)
  }

  // 插入或更新一条分组
  async upsertOneFriendGroup(data) {
    try {
      const result = await this.#service.upsertOne(data, ["ugUuid"])

      return result
    } catch (e) {
      console.error("upsertOneFriendGroup error:", e)

      return { message: e.message, success: false }
    }
  }

  // 批量添加分组
  async addManyFriendGroups(data) {
    try {
      return await this.#service.addMany(data)
    } catch (e) {
      console.log("addManyFriendGroups error:", e)
      return { message: e.message, success: false }
    }
  }

  // 批量更新分组
  async updateManyFriendGroups(data) {
    try {
      const result = await this.#service.updateMany(data)

      return result
    } catch (e) {
      console.error("updateManyFriendGroups error:", e)

      return { message: e.message, success: false }
    }
  }

  // 批量更新字段
  async updateManyFriendGroupFields(data, where) {
    try {
      return await this.#service.updateManyFields(data, where)
    } catch (e) {
      console.log("updateManyFriendGroupFields error:", e)
      return { message: e.message, success: false }
    }
  }

  // 查询单个分组
  async getOneFriendGroup(where, order) {
    try {
      return await this.#service.getOne(where, order)
    } catch (e) {
      console.log("getOneFriendGroup error:", e)
      return undefined
    }
  }

  // 查询全部分组
  async getAllFriendGroups(where, limit, order) {
    try {
      const result = await this.#service.getAll(where, limit, order, [])

      return result || []
    } catch (e) {
      console.error("getAllFriendGroups error:", e)

      return []
    }
  }

  // 查询最近更新时间
  async getFriendGroupLatestUpdateTime(where) {
    try {
      const res = await this.#service.getLatest(where)

      return res?.updatedAt
    } catch (e) {
      console.log("getFriendGroupLatestUpdateTime error:", e)
      return undefined
    }
  }

  // 删除分组
  async deleteManyFriendGroups(where) {
    try {
      return await this.#service.deleteMany(where)
    } catch (e) {
      console.log("deleteManyFriendGroups error:", e)
      return { message: e.message, success: false }
    }
  }

  // 清空所有分组
  async deleteAllFriendGroups() {
    try {
      return await this.#service.deleteAll()
    } catch (e) {
      console.log("deleteAllFriendGroups error:", e)
      return { message: e.message, success: false }
    }
  }

  // 统计分组数量
  async countFriendGroups(where) {
    try {
      return await this.#service.countNum(where)
    } catch (e) {
      console.log("countFriendGroups error:", e)
      return 0
    }
  }
}

module.exports = { Controller }
