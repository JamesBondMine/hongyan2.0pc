// eslint-disable-next-line @typescript-eslint/no-var-requires
const { DataTypes } = require("sequelize")

module.exports = {
  up: async (queryInterface) => {
    try {
      // groupChatsDBs 表中添加 isShowQrCode
      await queryInterface.addColumn("groupChatsDBs", "isShowQrCode", {
        type: DataTypes.TINYINT,
        defaultValue: 1,
      })

      // usersDBs 表中添加 nicknamePinyin / remarksPinyin
      await queryInterface.addColumn("usersDBs", "nicknamePinyin", {
        type: DataTypes.STRING,
      })
      await queryInterface.addColumn("usersDBs", "remarksPinyin", {
        type: DataTypes.STRING,
      })

      // 会话列表增加readTag
      await queryInterface.addColumn("conversationsDBs", "readTag", {
        type: DataTypes.TINYINT,
        defaultValue: 0,
      })

      // 删除 users 表中的增量时间
      await queryInterface.bulkDelete("syncTimeDBs", { syncTable: "usersDB" }, {})
    } catch (e) {
      console.log(e.message)
    }
  },
}
