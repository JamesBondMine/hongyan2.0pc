const { Service } = require("./service.cjs")
const Sequelize = require("sequelize")

class Controller {
  #service

  constructor(localDB) {
    this.#service = new Service(localDB)
  }

  // 插入一条
  async upsertOneUser(data) {
    try {
      return await this.#service.upsertOne(data, ["id"])
    } catch (e) {
      console.log(e)
    }
  }

  // 批量添加
  async addManyUsers(data) {
    try {
      return await this.#service.addMany(data)
    } catch (e) {
      console.log(e)
    }
  }

  // 批量更新
  async updateManyUsers(data) {
    try {
      return await this.#service.updateMany(data)
    } catch (e) {
      console.log(e)
    }
  }

  // 批量更新字段
  async updateManyUserFields(data, where) {
    try {
      return await this.#service.updateManyFields(data, where)
    } catch (e) {
      console.log(e)
    }
  }

  // 查询单个
  async getOneUser(where, order) {
    try {
      return await this.#service.getOne(where, order)
    } catch (e) {
      console.log(e)
    }
  }

  // 查询全部
  // async getAllUsers(where, limit, order) {
  //   try {
  //     return await this.#service.getAll(where, limit, order, [])
  //   } catch (e) {
  //     console.log(e)
  //   }
  // }

  // 查询最近更新
  async getUserLatestUpdateTime(where) {
    try {
      const res = await this.#service.getLatest(where)

      return res?.updatedAt
    } catch (e) {
      console.log(e)
    }
  }

  // 批量删除
  async deleteManyUsers(where) {
    try {
      return await this.#service.deleteMany(where)
    } catch (e) {
      console.log(e)
    }
  }

  // 查询全部
  async getAllUsers(where, limit, order, includeIn) {
    try {
      const currentWhere = { ...where }

      if (includeIn) {
        Object.keys(includeIn).forEach((key) => {
          currentWhere[key] = {
            [Sequelize.Op.in]: includeIn[key],
          }
        })
      }

      return await this.#service.getAll(currentWhere, limit, order, [])
    } catch (e) {
      console.log(e)
    }
  }

  async getQueryAllUsers(params) {
    try {
      const { where, excludeNotIn, ...rest } = params || {}
      const currentWhere = { ...where }

      if (excludeNotIn) {
        Object.keys(excludeNotIn).forEach((key) => {
          currentWhere[key] = {
            [Sequelize.Op.notIn]: excludeNotIn[key],
          }
        })
      }

      return await this.#service.getAllParams({
        where: currentWhere,
        ...rest,
      })
    } catch (e) {
      console.log(e)
    }
  }

  // 分页查询
  async getUsersList(queryParams) {
    const {
      pageNo = 1,
      pageSize = 100,
      where,
      order,
      includeIn,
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

    if (includeIn) {
      Object.keys(includeIn).forEach((key) => {
        currentWhere[key] = {
          [Sequelize.Op.or]: includeIn[key],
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

  // 获取分组成员总数和在线人员总数
  async getAllUserAndOnlineCount({ where, excludeNotIn }) {
    where = where || {}

    if (excludeNotIn) {
      Object.keys(excludeNotIn).forEach((key) => {
        where[key] = {
          [Sequelize.Op.notIn]: excludeNotIn[key],
        }
      })
    }

    try {
      return await this.#service.getAllParams({
        attributes: [
          "ugUuid",
          [Sequelize.fn("COUNT", Sequelize.col("id")), "totalCount"],
          [Sequelize.fn("SUM", Sequelize.where(Sequelize.col("onlineStatus"), true)), "onlineCount"],
        ],
        group: ["ugUuid"],
        where,
      })
    } catch (e) {
      return undefined
    }
  }
}

module.exports = { Controller }
