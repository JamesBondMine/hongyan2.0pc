const { DataTypes } = require("sequelize")
const { BaseService } = require("../baseService.cjs")

class Service extends BaseService {
  constructor(localDB) {
    super(localDB, "queueTaskDB", {
      // 任务队列类型
      taskType: {
        type: DataTypes.TINYINT,
        allowNull: false,
      },
      // 任务队列参数
      taskParams: {
        type: DataTypes.JSON,
        allowNull: false,
      },
    })
  }

  // 分页查询
  async getAllTask(params) {
    try {
      return await super.getAllParams(params)
    } catch (e) {
      return undefined
    }
  }
}

module.exports = { Service }
