const { DataTypes, Op, cast, col, where, fn, literal } = require("sequelize")
const { BaseService } = require("../baseService.cjs")

class Service extends BaseService {
  constructor(localDB) {
    super(localDB, "messagesDB", {
      id: {
        type: DataTypes.STRING,
        allowNull: false,
        primaryKey: true,
      },
      ackMsgId: DataTypes.STRING,
      type: DataTypes.STRING,
      body: DataTypes.JSON,
      // 消息搜索关键词
      searchKeyword: DataTypes.STRING,
      referenceId: DataTypes.STRING,
      targetId: DataTypes.STRING,
      conversationId: DataTypes.STRING,
      conversationType: DataTypes.STRING,
      fromUserId: DataTypes.STRING,
      senderName: DataTypes.STRING,
      senderAvatar: DataTypes.STRING,
      timestamp: DataTypes.INTEGER,
      inComingRead: DataTypes.BOOLEAN,
      blockListOnTime: DataTypes.BOOLEAN,
      isIBlockMessage: DataTypes.BOOLEAN,
      gameStickersAnimationOver: DataTypes.BOOLEAN,
      readStatus: DataTypes.JSON,
      recallStatus: DataTypes.INTEGER,
      messageFailed: {
        type: DataTypes.ENUM,
        values: ["SENDING", -3, -2, -4, -10],
      },
    })
  }

  addOneMessage(data) {
    return super.upsertOne(data, ["id"])
  }

  // 批量更新
  updateMany(data) {
    return super.updateMany(data, [
      "ackMsgId",
      "type",
      "body",
      "searchKeyword",
      "targetId",
      "referenceId",
      "conversationId",
      "conversationType",
      "fromUserId",
      "senderName",
      "senderAvatar",
      "timestamp",
      "inComingRead",
      "blockListOnTime",
      "isIBlockMessage",
      "gameStickersAnimationOver",
      "readStatus",
      "recallStatus",
      "messageFailed",
    ])
  }

  // 根据会话id，查询message消息，按时间倒序，分页查询
  async getAllByConversationId(params) {
    try {
      const { conversationId, pageSize = 50, pageNumber = 1 } = params
      const offset = (pageNumber - 1) * pageSize

      return await super.getAllParams({
        where: { conversationId, type: { [Op.ne]: "DELETE" } }, // asc 由小到大
        order: [
          ["timestamp", "DESC"],
          [cast(col("ackMsgId"), "SIGNED"), "DESC"],
        ],
        limit: pageSize,
        offset,
      })
    } catch (e) {
      return undefined
    }
  }

  // 根据id 查询会话信息
  async getByMessageId(messageId) {
    try {
      let res = await super.getOneByParams({ where: { id: messageId } })

      if (!res) {
        res = await super.getOneByParams({ where: { ackMsgId: messageId } })
      }

      return res
    } catch (e) {
      return undefined
    }
  }

  // 根据会话id，查询最近一次变更的
  async getLatestByConversationId(conversationId) {
    try {
      return await super.getOneByParams({
        where: {
          conversationId,
          type: { [Op.in]: ["TEXT", "IMAGE", "VIDEO", "AT", "AT_TO_TEXT", "FILE", "CARD", "SRICKERS"] },
        },
        order: [["timestamp", "DESC"]],
        limit: 1,
      })
    } catch (e) {
      return undefined
    }
  }
}

module.exports = { Service }
