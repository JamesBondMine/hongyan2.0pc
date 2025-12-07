const { Service } = require("./service.cjs")

class Controller {
  #service

  constructor(localDB) {
    this.#service = new Service(localDB)
  }

  // 插入一条
  upsertOneInvitation(data) {
    return this.#service.upsertOne(data, ["hashKey"])
  }

  // 批量添加
  addManyInvitations(data) {
    return this.#service.addMany(data)
  }

  // 批量更新
  updateManyInvitations(data) {
    return this.#service.updateMany(data)
  }

  // 批量更新字段
  updateManyInvitationFields(data, where) {
    return this.#service.updateManyFields(data, where)
  }

  // 查询单个
  getOneInvitation(where, order) {
    return this.#service.getOne(where, order)
  }

  // 查询全部
  getAllInvitations(where, limit, order) {
    return this.#service.getAll(where, limit, order, [])
  }

  // 批量删除
  deleteManyInvitations(where) {
    return this.#service.deleteMany(where)
  }

  // 统计数量
  countInvitations(where) {
    return this.#service.countNum(where)
  }
}

module.exports = { Controller }
