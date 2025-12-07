const { Service } = require("./service.cjs")

class Controller {
  #service
  constructor(localDB) {
    this.#service = new Service(localDB)
  }

  // 设置，根据用户id，进行配置
  async setUserConfig(data) {
    try {
      return await this.#service.add(data)
    } catch (e) {
      return undefined
    }
  }

  // 根据用户id获取用户配置
  async getUserConfig(userId) {
    try {
      return await this.#service.getOne(userId)
    } catch (e) {
      return undefined
    }
  }
}

module.exports = { Controller }
