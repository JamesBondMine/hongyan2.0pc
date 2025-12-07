const { Service } = require("./service.cjs")

class Controller {
  #service

  constructor(localDB) {
    this.#service = new Service(localDB)
  }

  // 插入或更新一条
  upsertOneSyncTime(data) {
    return this.#service.upsertOne(data, ["syncTable"])
  }

  // 查询增量时间
  async getOneSyncTime(where) {
    try {
      const res = await this.#service.getOne(where)

      if (res) {
        if (!res.syncTime) return undefined

        if (!res.renewalTime) return res.syncTime

        return res.renewalTime > res.syncTime ? res.renewalTime : res.syncTime
      }

      return undefined
    } catch (e) {
      return undefined
    }
  }

  // 批量删除
  deleteManySyncTimes(where) {
    return this.#service.deleteMany(where)
  }

  // 重置增量更新时间
  resetSyncTime() {
    return this.#service.deleteAll()
  }
}

module.exports = { Controller }
