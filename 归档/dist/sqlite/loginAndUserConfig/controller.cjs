const { Service } = require("./service.cjs")

class Controller {
  #service
  constructor(localDB) {
    this.#service = new Service(localDB)
  }

  // 设置
  async setLoginAndUserConfig(data) {
    try {
      return await this.#service.add(data)
    } catch (e) {
      return undefined
    }
  }

  // 根据登陆的网络获取
  async getLoginAndUserConfig(loginNetwork) {
    try {
      return await this.#service.getOne(loginNetwork)
    } catch (e) {
      return undefined
    }
  }

  // 根据登陆的网络获取所有用户
  async getLoginAndUserConfigAll(data) {
    try {
      return await this.#service.getAll(data)
    } catch (e) {
      return undefined
    }
  }

  // 删除登录记录用户
  async deleteLoginAndUserConfig(where) {
    try {
      return await this.#service.delete(where)
    } catch (e) {
      return undefined
    }
  }

  // 删除表
  async dropLoginAndUserConfig() {
    try {
      return await this.#service.drop()
    } catch (e) {
      return undefined
    }
  }

  // 获取最近一次的登陆
  async getLoginAndUserConfigLatest() {
    try {
      return await this.#service.getLatest()
    } catch (e) {
      return undefined
    }
  }
}

module.exports = { Controller }
