const { DataTypes } = require("sequelize")
const { BaseService } = require("../baseService.cjs")

class Service extends BaseService {
  constructor(localDB) {
    super(localDB, "groupChatMembersDB", {
      // 群聊Id + 用戶Id
      id: {
        type: DataTypes.STRING,
        allowNull: false,
        primaryKey: true,
      },
      // 群聊ID
      groupId: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      // 用户ID
      userId: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      // 群成员用户名称
      username: DataTypes.STRING,
      // 群成员在群里的昵称
      nickname: DataTypes.STRING,
      // 群成员用户昵称
      userNickname: DataTypes.STRING,
      // 用户头像
      avatar: {
        type: DataTypes.STRING,
      },
      // 群成员备注
      remarks: DataTypes.STRING,
      // 是否被禁言
      muted: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
      },
      // 禁言时长
      duration: DataTypes.INTEGER,
      // 群成员权限 "OWNER", "ADMIN", "MEMBER"
      role: DataTypes.STRING,
      roleId: DataTypes.NUMBER,
      // 角色名称
      roleName: DataTypes.STRING,
      // 英文角色名称
      roleNameEn: DataTypes.STRING,
      // 群成员活跃积分
      activityScore: {
        type: DataTypes.NUMBER,
        defaultValue: 0,
      },
    })
  }
}

module.exports = { Service }
