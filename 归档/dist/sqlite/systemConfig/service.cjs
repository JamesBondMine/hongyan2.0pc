const { DataTypes } = require("sequelize")
const { BaseService } = require("../baseService.cjs")

class Service extends BaseService {
  constructor(localDB) {
    super(localDB, "systemConfigDB", {
      // 企业号
      loginNetwork: {
        type: DataTypes.STRING,
        allowNull: false,
        unique: "configId",
      },
      // 配置项
      configOption: {
        type: DataTypes.STRING,
        allowNull: false,
        unique: "configId",
      },
      // 配置值
      configVal: DataTypes.STRING,
    })
  }
}

module.exports = { Service }
