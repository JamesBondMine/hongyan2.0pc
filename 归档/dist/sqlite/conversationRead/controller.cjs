const { Service } = require("./service.cjs")

class Controller {
  #service

  constructor(localDB) {
    this.#service = new Service(localDB)
  }

  // 分页查询数据
  getConversationReadByPaging(params) {
    return this.#service.getAllByPaging(params)
  }

  // 更新或插入一条数据
  upsertOneConversationRead(data) {
    return this.#service.upsertOne(data, ["id"])
  }
}

module.exports = { Controller }
