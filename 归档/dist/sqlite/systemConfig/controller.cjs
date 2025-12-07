const { Service } = require("./service.cjs")

class Controller {
  #service

  constructor(localDB) {
    this.#service = new Service(localDB)
  }

  // 插入或更新一条
  upsertOneSystemConfig(data) {
    return this.#service.upsertOne(data, ["loginNetwork", "configOption"])
  }

  // 查询配置项
  async getOneSystemConfig(where) {
    try {
      const res = await this.#service.getOne(where)

      if (!res || !res.configVal) return undefined

      return res.configVal
    } catch (e) {
      return undefined
    }
  }

  // 删除表
  dropSystemConfig() {
    return this.#service.dropTable()
  }
}

module.exports = { Controller }
