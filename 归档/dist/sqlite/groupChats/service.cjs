const { DataTypes } = require("sequelize")
const { BaseService } = require("../baseService.cjs")

class Service extends BaseService {
  constructor(localDB) {
    super(localDB, "groupChatsDB", {
      // 群聊 Id
      id: {
        type: DataTypes.STRING,
        allowNull: false,
        primaryKey: true,
      },
      // 群聊名称
      name: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      // 群聊头像
      avatar: {
        type: DataTypes.STRING,
      },
      // 群聊状态 "BANNED", "NORMAL", "DELETED"
      status: {
        type: DataTypes.STRING,
        defaultValue: "NORMAL",
      },
      // 群聊成员数量
      memberCount: DataTypes.SMALLINT,
      // 当前登录用户在群内的权限 "OWNER", "ADMIN", "MEMBER"
      currentUserRole: {
        type: DataTypes.STRING,
        defaultValue: "MEMBER",
      },
      doNotDisturbed: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
      },
      stickToToped: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
      },
      // 群公告
      announcement: {
        type: DataTypes.JSONB,
        defaultValue: {},
      },
      // 用于判断是否需要展示禁言输入框
      groupMuted: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
      },
      // 禁言结束时间
      remainingTime: DataTypes.INTEGER,
      userInGroup: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
      },
      disbandedFromGroup: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
      },
      removedFromGroup: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
      },
      isPrivateChat: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
      },
      // 群邀请确认
      isNeedVerify: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
      },
      // 群关闭音视频
      isNetCall: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
      },
      // 新成员可查看历史记录
      isShowHistory: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
      },
      // 后台群提示开关
      groupInformStatus: {
        type: DataTypes.TINYINT,
        defaultValue: 1,
      },
      // 是否展示群二维码
      isShowQrCode: {
        type: DataTypes.TINYINT,
        defaultValue: 1,
      },
      type: DataTypes.STRING,
      // 是否展示群活跃等级
      isActiveEnabled: {
        type: DataTypes.TINYINT,
        defaultValue: 0,
      },
    })
  }
}

module.exports = { Service }
