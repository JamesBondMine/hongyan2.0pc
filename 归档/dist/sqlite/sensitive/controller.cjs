const { Service } = require("./service.cjs")

class Controller {
  #service
  constructor(localDB) {
    this.#service = new Service(localDB)
  }

  // 批量添加
  async addSensitiveMany(data) {
    try {
      return await this.#service.addMany(data)
    } catch (e) {
      return undefined
    }
  }

  //批量更新敏感词
  async updateSensitiveMany(data) {
    try {
      return await this.#service.updateMany(data)
    } catch (e) {
      return undefined
    }
  }

  // 批量删除敏感词
  async deleteSensitiveMany(data) {
    try {
      return await this.#service.deleteMany(data)
    } catch (e) {
      return undefined
    }
  }

  // 获取全部敏感词数据
  async getSensitiveAll() {
    try {
      return await this.#service.getAll()
    } catch (e) {
      return undefined
    }
  }
  // 获取最近一次的更新时间
  async getSensitiveLatestUpdateTime() {
    try {
      const require = await this.#service.getLatest()
      return require?.updatedAt
    } catch (e) {
      return undefined
    }
  }
}

module.exports = { Controller }
