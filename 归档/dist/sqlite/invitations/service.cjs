const { DataTypes } = require("sequelize")
const { BaseService } = require("../baseService.cjs")

class Service extends BaseService {
  constructor(localDB) {
    super(localDB, "invitationsDB", {
      // hash索引 唯一值
      hashKey: {
        type: DataTypes.STRING,
        allowNull: false,
        primaryKey: true,
      },
      // 请求状态 0: 申请中 1:已通过 2:已过期
      beStatus: DataTypes.SMALLINT,
      // 已读状态
      isRead: {
        type: DataTypes.SMALLINT,
        defaultValue: 0,
      },
      // 删除状态
      isDel: {
        type: DataTypes.SMALLINT,
        defaultValue: 0,
      },
    })
  }

  // 批量更新
  async updateMany(data) {
    return super.updateMany(data, ["beStatus", "isRead", "isDel"])
  }
}

module.exports = { Service }
