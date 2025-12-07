const { Service } = require("./service.cjs")

class Controller {
  #service

  constructor(localDB) {
    this.#service = new Service(localDB)
  }

  // 获取全部数据
  getAllQueueTask(params) {
    return this.#service.getAllTask(params)
  }

  // 更新或插入一条数据
  upsertOneQueueTask(data) {
    return this.#service.upsertOne(data, ["id"])
  }

  // 清空数据
  deleteManyQueueTask(where) {
    return this.#service.deleteMany(where)
  }

  // 重置表
  resetQueueTask() {
    return this.#service.deleteAll()
  }
}

module.exports = { Controller }
