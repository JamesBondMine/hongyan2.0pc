const { DataTypes } = require("sequelize")
const { BaseService } = require("../baseService.cjs")

class Service extends BaseService {
  constructor(localDB) {
    super(localDB, "friendGroupsDB", {
      // 分组唯一id
      ugUuid: {
        type: DataTypes.STRING,
        allowNull: false,
        primaryKey: true,
      },
      // 分组ID（冗余字段，与 ugUuid 相同）
      id: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      // 分组名称
      ugName: {
        type: DataTypes.STRING,
        allowNull: false,
        defaultValue: "",
      },
      // 分组排序
      ugOrder: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0,
      },
      // 分组类型  -1:默认分组，1:用户分组
      ugType: {
        type: DataTypes.STRING,
        allowNull: false,
        defaultValue: "1",
      },
      // 分组更新时间
      ugUpdateDateTime: {
        type: DataTypes.STRING,
        allowNull: true,
      },
    })
  }

  // 批量更新
  async updateMany(data) {
    return super.updateMany(data, ["id", "ugName", "ugOrder", "ugType", "ugUpdateDateTime"])
  }
}

module.exports = { Service }
