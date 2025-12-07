const { Service } = require("./service.cjs")

class Controller {
  #service

  constructor(localDB) {
    this.#service = new Service(localDB)
  }

  // 更新或插入一条数据
  upsertOneConversation(data) {
    return this.#service.upsertOne(data, ["id"])
  }

  // 批量添加
  addConversationsMany(data) {
    return this.#service.addMany(data)
  }

  // 批量更新
  updateConversationsMany(data) {
    return this.#service.updateMany(data)
  }

  // 批量删除
  deleteConversationsMany(ids) {
    return this.#service.deleteMany({ id: ids })
  }

  // 统计会话的未读总数
  getConversationsCount() {
    return this.#service.getUnreadCount()
  }

  // 按条件查询会话数据,理论上能获取各种条件的 会话数据
  getConversations(data) {
    return this.#service.getAll(data)
  }

  // 获取全部会话数据
  getConversationsAll() {
    return this.#service.getAll()
  }

  // 根据会话类型获取最近N条数据
  getConversationsByType(data) {
    const { searchType, size } = data

    return this.#service.getAll({ searchType, size })
  }

  // 根据id获取会话数据
  getConversationsById(id) {
    return this.#service.getOneByParams({ where: { id } })
  }

  // 获取最近一次的更新时间
  async getConversationsLatestUpdateTime() {
    try {
      const require = await this.#service.getLatest()

      return require?.updatedAt
    } catch (e) {
      return undefined
    }
  }
}

module.exports = { Controller }
