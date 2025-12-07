const { DataTypes, Op, where } = require("sequelize")
const { BaseService } = require("../baseService.cjs")

class Service extends BaseService {
  constructor(localDB) {
    super(localDB, "conversationsDB", {
      id: {
        type: DataTypes.STRING,
        allowNull: false,
        primaryKey: true,
      },
      // 会话类型 单聊 群聊 群发助手 0，1，3
      dialogType: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      // FRIEND GROUP
      type: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      targetId: {
        type: DataTypes.STRING,
        unique: true,
        allowNull: false,
      },
      latestMessageId: DataTypes.STRING, // 最后一条消息 ID
      latestMessageTimestamp: DataTypes.INTEGER, // 最后一条消息的时间
      pinnedTime: DataTypes.INTEGER, // 会话置顶时间
      unreadCount: DataTypes.INTEGER, // 消息未读数
      remarks: DataTypes.STRING, //  会话备注 目前只有单聊会有
      doNotDisturbed: {
        type: DataTypes.BOOLEAN, // 免打扰
        defaultValue: false,
      },
      avatar: DataTypes.STRING, // 头像
      name: DataTypes.STRING, // 会话名称
      readTag: {
        type: DataTypes.TINYINT,
        defaultValue: 0,
      },
      // 清除未读数本地记录时间
      // clearUnReadTime: {
      //   type: DataTypes.INTEGER,
      //   defaultValue: 0,
      // },
    })
  }

  // 查询全部数据，
  async getAll(params) {
    try {
      if (params) {
        const { searchType, size, time, isTop, isAllUnread, ids } = params

        let whereClause = {}
        if (time) {
          whereClause.latestMessageTimestamp = {
            [Op.lt]: time,
          }
        }
        if (searchType && searchType.length) {
          const resSearchType = searchType.filter((item) => ["FRIEND", "GROUP"].includes(item))
          if (resSearchType.length) {
            whereClause.type = {
              [Op.in]: resSearchType,
            }
          }
        }

        if (isTop) {
          whereClause.pinnedTime = {
            [Op.ne]: 0,
          }
        } else if (isTop === false) {
          whereClause.pinnedTime = {
            [Op.eq]: 0,
          }
        }
        if (isAllUnread) {
          whereClause[Op.or] = [{ unreadCount: { [Op.ne]: 0 } }, { readTag: 1 }]
        }

        if (ids) {
          whereClause.id = ids
        }

        let queryOptions = {
          where: whereClause,
        }

        if (isTop) {
          queryOptions.order = [["pinnedTime", "DESC"]]
        } else {
          queryOptions.order = [["latestMessageTimestamp", "DESC"]]
        }

        if (size) {
          queryOptions.limit = size
        }

        const require = await super.getAllParams(queryOptions)

        return require
      }

      const require = await super.getAllParams()

      return require
    } catch (e) {
      console.log(e)
      return undefined
    }
  }

  // 查询最近一次变更的
  getLatest() {
    return super.getOneByParams({
      order: [["updatedAt", "DESC"]],
      limit: 1,
    })
  }

  // 批量更新
  updateMany(data) {
    return super.updateMany(data, [
      "latestMessageId",
      "latestMessageTimestamp",
      "pinnedTime",
      "unreadCount",
      "remarks",
      "doNotDisturbed",
      "avatar",
      "name",
      "readTag",
      // "clearUnReadTime",
    ])
  }

  // 根据id 查询会话信息
  // getById(id) {
  //   return super.getOneByParams({ where: { id } })
  // }

  // 统计未读总数
  async getUnreadCount() {
    try {
      const baseModel = this._getBaseModel()
      const unreadCount = await baseModel.sum("unreadCount", {
        where: {
          doNotDisturbed: { [Op.or]: [false, null] },
        },
      })

      const readTagCount = await baseModel.count({
        where: {
          readTag: 1,
          unreadCount: 0,
          doNotDisturbed: { [Op.or]: [false, null] },
        },
      })

      return unreadCount + readTagCount
    } catch (e) {
      console.log(e.message)
      return undefined
    }
  }
}

module.exports = { Service }
