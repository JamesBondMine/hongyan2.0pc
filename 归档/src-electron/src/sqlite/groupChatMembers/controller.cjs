const { Service } = require("./service.cjs")

class Controller {
  #localDB
  #service

  constructor(localDB) {
    this.#localDB = localDB
    this.#service = new Service(localDB)
  }

  // 插入更新一条
  async upsertOneGroupChatMember(data) {
    try {
      return await this.#service.upsertOne(data, ["id"])
    } catch (e) {
      console.log(e)
    }
  }

  // 批量添加
  async addManyGroupChatMembers(data) {
    try {
      return await this.#service.addMany(data)
    } catch (e) {
      console.log(e)
    }
  }

  // 批量更新
  async updateManyGroupChatMembers(
    data,
    updateFields = [
      "userId",
      "groupId",
      "username",
      "nickname",
      "userNickname",
      "avatar",
      "remarks",
      "muted",
      "duration",
      "role",
      "roleId",
      "roleName",
      "roleNameEn",
    ],
  ) {
    try {
      return await this.#service.updateMany(data, updateFields)
    } catch (e) {
      console.log(e)
    }
  }

  // 批量更新字段
  async updateManyGroupChatMemberFields(data, where) {
    try {
      return await this.#service.updateManyFields(data, where)
    } catch (e) {
      console.log(e)
    }
  }

  // 查询单个
  async getOneGroupChatMember(where, order) {
    try {
      return await this.#service.getOne(where, order)
    } catch (e) {
      console.log(e)
    }
  }

  // 查询全部
  async getAllGroupChatMembers(where, limit, order) {
    try {
      // return await this.#service.getAll(where, limit, order, [
      //   { model: this.#localDB.models.usersDB, attributes: ["remarks", "username", "nickname"] },
      // ])
      return await this.#service.getAll(where, limit, order, [])
    } catch (e) {
      console.log(e)
    }
  }

  // 查询最近更新
  async getGroupChatMemberLatestUpdateTime(where) {
    try {
      const res = await this.#service.getLatest(where)

      return res?.updatedAt
    } catch (e) {
      console.log(e)
    }
  }

  // 批量删除
  async deleteManyGroupChatMembers(where) {
    try {
      return await this.#service.deleteMany(where)
    } catch (e) {
      console.log(e)
    }
  }

  // 统计数量
  countGroupChatMembers(where) {
    return this.#service.countNum(where)
  }
}

module.exports = { Controller }
