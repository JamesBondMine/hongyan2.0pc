const { DataTypes } = require("sequelize")
const { BaseService } = require("../baseService.cjs")

class Service extends BaseService {
  constructor(localDB) {
    super(localDB, "usersDB", {
      // 用户Id
      id: {
        type: DataTypes.STRING,
        allowNull: false,
        primaryKey: true,
      },
      // 用户账号
      username: DataTypes.STRING,
      // 用户邮箱
      usermail: DataTypes.STRING,
      // 用户手机号
      userphone: DataTypes.STRING,
      // 用户的昵称
      nickname: DataTypes.STRING,
      // 用户昵称拼音（支持拼音搜索）
      nicknamePinyin: DataTypes.STRING,
      // 用户性别
      usersex: DataTypes.SMALLINT,
      // 用户头像的 URL
      avatar: DataTypes.STRING,
      // 头像挂件
      headWearUrl: DataTypes.STRING,
      // 用户背景图
      userBackgroundFile: DataTypes.STRING,
      // 用户的备注
      remarks: DataTypes.STRING,
      // 用户的备注拼音（支持拼音搜索）
      remarksPinyin: DataTypes.STRING,
      // 用户的描述
      description: DataTypes.STRING,
      // 是否在黑名单
      blocked: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
      },
      // 是否设置了勿扰模式
      doNotDisturbed: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
      },
      // 是否置顶
      stickToToped: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
      },
      // 是否在线
      onlineStatus: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
      },
      // 注销操作人 ID
      operatorsId: DataTypes.STRING,
      // 用户状态：0:正常 1:禁用 3注销中 4注销完成
      disableStatus: {
        type: DataTypes.SMALLINT,
        defaultValue: 0,
      },
      // 分组 ID
      ugUuid: DataTypes.STRING,
      role: DataTypes.STRING,
      // 角色ID
      roleId: DataTypes.NUMBER,
      // 用户所属角色
      roleName: DataTypes.STRING,
      roleNameEn: DataTypes.STRING,
      // 隐藏角色标签
      hiddenRoleLabel: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
      },
      // 离线时长配置 0 不展示离线时间，1 展示离线时间，默认 0
      showOfflineStatus: {
        type: DataTypes.SMALLINT,
        defaultValue: 0,
      },
      // 用户类型 0：普通用户
      usertype: {
        type: DataTypes.SMALLINT,
        defaultValue: 0,
      },
      // 好友状态 --> 1：是好友 0：不是好友（已删除好友）
      status: DataTypes.SMALLINT,
      // 用户昵称排序字段
      nicknameSort: {
        type: DataTypes.STRING,
        allowNull: true,
        defaultValue: null,
      },
    })
  }

  // 批量更新
  async updateMany(data) {
    return super.updateMany(data, [
      "username",
      "usermail",
      "userphone",
      "nickname",
      "nicknamePinyin",
      "usersex",
      "avatar",
      "headWearUrl",
      "userBackgroundFile",
      "remarks",
      "remarksPinyin",
      "description",
      "blocked",
      "doNotDisturbed",
      "stickToToped",
      "onlineStatus",
      "operatorsId",
      "disableStatus",
      "ugUuid",
      "role",
      "roleId",
      "roleName",
      "roleNameEn",
      "hiddenRoleLabel",
      "showOfflineStatus",
      "usertype",
      "status",
    ])
  }
}

module.exports = { Service }
