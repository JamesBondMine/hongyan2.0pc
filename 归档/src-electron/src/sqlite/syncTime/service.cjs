const { DataTypes } = require("sequelize")
const { BaseService } = require("../baseService.cjs")

class Service extends BaseService {
  constructor(localDB) {
    super(localDB, "syncTimeDB", {
      // 更新表
      syncTable: {
        type: DataTypes.STRING,
        allowNull: false,
        primaryKey: true,
      },
      // 增量时间
      syncTime: DataTypes.STRING,
      // 更新时间
      renewalTime: DataTypes.STRING,
    })
  }
}

module.exports = { Service }
