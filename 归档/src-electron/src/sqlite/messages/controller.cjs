const { Service } = require("./service.cjs")
const { Op } = require("sequelize")

class Controller {
  #service

  constructor(localDB) {
    this.#service = new Service(localDB)
  }

  // 批量添加消息
  async addMessagesMany(data) {
    try {
      return await this.#service.addMany(data)
    } catch (e) {
      return undefined
    }
  }

  // 批量一个消息
  async addOneMessage(data) {
    try {
      return await this.#service.addOneMessage(data)
    } catch (e) {
      return undefined
    }
  }

  //批量更新消息
  async updateMessagesMany(data) {
    try {
      return await this.#service.updateMany(data)
    } catch (e) {
      return undefined
    }
  }

  //根据id批量删除消息
  async deleteMessagesMany(data) {
    try {
      return await this.#service.deleteMany({
        id: {
          [Op.in]: data,
        },
      })
    } catch (e) {
      return undefined
    }
  }

  // 根据 会话id 和 发送人id 批量删除消息
  async deleteMessagesByConversationIdAndFromUserId(data) {
    try {
      console.log("开始删除本地历史消息", data)
      return await this.#service.deleteMany({
        conversationId: { [Op.in]: [data.conversationId] },
        fromUserId: { [Op.in]: data.fromUserId },
      })
    } catch (e) {
      console.log("删除本地历史消息异常", e)
      return undefined
    }
  }

  // 根据会话id批量删除消息
  async deleteMessagesByConversationId({ conversationId, timestamp }) {
    try {
      const deleteWhere = {
        conversationId,
      }

      if (timestamp) {
        deleteWhere["timestamp"] = {
          [Op.lte]: timestamp,
        }
      }

      return await this.#service.deleteMany(deleteWhere)
    } catch (e) {
      return undefined
    }
  }

  // 根据发送人id批量删除消息
  async deleteMessagesByFromUserId(data) {
    try {
      return await this.#service.deleteMany(data)
    } catch (e) {
      return undefined
    }
  }

  // 根据会话id 分页查询消息
  async getMessagesByConversationId(data) {
    try {
      return await this.#service.getAllByConversationId(data)
    } catch (e) {
      return undefined
    }
  }

  // 根据messageId 查询消息
  async getMessageById(id) {
    try {
      return await this.#service.getByMessageId(id)
    } catch (e) {
      return undefined
    }
  }

  // 通过会话id 获取最后一条有效的消息 ["TEXT","IMAGE","VIDEO","AT","AT_TO_TEXT","FILE","CARD","SRICKERS"]
  async getLastMessageByConversationId(conversationId) {
    try {
      return await this.#service.getLatestByConversationId(conversationId)
    } catch (e) {
      return undefined
    }
  }

  // 关键词模糊查询消息，按时间倒序
  async getMessagesByKeyword(searchVal) {
    try {
      return await this.#service.getAllParams({
        where: {
          type: ["TEXT", "AT", "FILE"],
          searchKeyword: { [Op.substring]: searchVal },
        },
        order: [["timestamp", "DESC"]],
      })
    } catch (e) {
      return undefined
    }
  }

  // 关键词模糊查询消息，按时间倒序，分页查询
  async queryMessagesByKeywordWithPage(searchParams) {
    const {
      pageNum = 1,
      pageSize = 100,
      where,
      order,
      includes,
      excludes,
      attributes,
      searchValue,
      searchKeys = [],
    } = searchParams || {}
    const currentWhere = { ...where }

    if (excludes) {
      Object.keys(excludes).forEach((key) => {
        currentWhere[key] = {
          [Op.notIn]: excludes[key],
        }
      })
    }

    if (includes) {
      Object.keys(includes).forEach((key) => {
        currentWhere[key] = {
          [Op.or]: includes[key],
        }
      })
    }

    if (searchKeys && searchKeys.length > 0) {
      currentWhere[Op.or] = searchKeys.map((key) => {
        return {
          [key]: {
            [Op.substring]: searchValue,
          },
        }
      })
    }

    try {
      return await this.#service.getAllParams({
        attributes,
        order,
        where: currentWhere,
        limit: pageSize,
        offset: (pageNum - 1) * pageSize,
      })
    } catch (e) {
      return undefined
    }
  }
}

module.exports = { Controller }
