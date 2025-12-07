const { Service } = require("./service.cjs")
const Sequelize = require("sequelize")

class Controller {
  #service

  constructor(localDB) {
    this.#service = new Service(localDB)
  }

  // 插入更新一条
  async upsertOneGroupChat(data) {
    try {
      return await this.#service.upsertOne(data, ["id"])
    } catch (e) {
      console.log(e)
    }
  }

  // 批量添加
  async addManyGroupChats(data) {
    try {
      return await this.#service.addMany(data)
    } catch (e) {
      console.log(e)
    }
  }

  // 批量更新
  async updateManyGroupChats(
    data,
    updateFields = [
      "name",
      "avatar",
      "status",
      "memberCount",
      "currentUserRole",
      "doNotDisturbed",
      "stickToToped",
      "announcement",
      "groupMuted",
      "remainingTime",
      "userInGroup",
      "disbandedFromGroup",
      "removedFromGroup",
      "isPrivateChat",
      "isNeedVerify",
      "isNetCall",
      "isShowHistory",
      "type",
      "isActiveEnabled",
    ],
  ) {
    try {
      return await this.#service.updateMany(data, updateFields)
    } catch (e) {
      console.log(e)
    }
  }

  // 批量更新字段
  async updateManyGroupChatFields(data, where) {
    try {
      return await this.#service.updateManyFields(data, where)
    } catch (e) {
      console.log(e)
    }
  }

  // 查询单个
  async getOneGroupChat(where, order) {
    try {
      return await this.#service.getOne(where, order)
    } catch (e) {
      console.log(e)
    }
  }

  // 查询全部
  async getAllGroupChats(where, limit, order) {
    try {
      return await this.#service.getAll(where, limit, order, [])
    } catch (e) {
      console.log(e)
    }
  }

  // 查询最近更新
  async getGroupChatLatestUpdateTime(where) {
    try {
      const res = await this.#service.getLatest(where)

      return res?.updatedAt
    } catch (e) {
      console.log(e)
    }
  }

  // 批量删除
  async deleteManyGroupChats(where) {
    try {
      return await this.#service.deleteMany(where)
    } catch (e) {
      console.log(e)
    }
  }

  // 分页查询
  async getQueryGroupChats(queryParams) {
    const {
      pageNo = 1,
      pageSize = 100,
      where,
      order,
      excludeNotIn,
      attributes,
      searchValue,
      searchKeys = [],
    } = queryParams || {}
    const currentWhere = { ...where }

    if (excludeNotIn) {
      Object.keys(excludeNotIn).forEach((key) => {
        currentWhere[key] = {
          [Sequelize.Op.notIn]: excludeNotIn[key],
        }
      })
    }

    if (searchKeys.length > 0 && searchValue) {
      // 搜索包含字段
      currentWhere[Sequelize.Op.or] = searchKeys.map((key) => {
        return {
          [key]: {
            [Sequelize.Op.like]: `%${searchValue}%`,
          },
        }
      })
    }

    try {
      return await this.#service.findAndCountAll({
        attributes,
        order,
        where: currentWhere,
        offset: (pageNo - 1) * pageSize,
        limit: pageSize,
      })
    } catch (e) {
      return undefined
    }
  }
}

module.exports = { Controller }
