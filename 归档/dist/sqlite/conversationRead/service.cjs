const { DataTypes } = require("sequelize")
const { BaseService } = require("../baseService.cjs")

class Service extends BaseService {
  constructor(localDB) {
    super(localDB, "conversationReadDB", {
      id: {
        type: DataTypes.STRING,
        allowNull: false,
        primaryKey: true,
      },
      // 清除未读数本地记录时间
      clearUnReadTime: {
        type: DataTypes.INTEGER,
        defaultValue: 0,
      },
    })
  }

  // 分页查询
  async getAllByPaging(params) {
    try {
      const { pageSize = 500, pageNumber = 1 } = params
      const offset = (pageNumber - 1) * pageSize

      return await super.getAllParams({
        limit: pageSize,
        offset,
      })
    } catch (e) {
      return undefined
    }
  }

  // 批量更新
  updateMany(data) {
    return super.updateMany(data, ["clearUnReadTime"])
  }
}

module.exports = { Service }
