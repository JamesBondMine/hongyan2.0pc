// eslint-disable-next-line @typescript-eslint/no-var-requires
const { DataTypes } = require("sequelize")

module.exports = {
  up: async (queryInterface) => {
    try {
      // conversationsDB 表中添加 clearUnReadTime
      await queryInterface.addColumn("groupChatsDBs", "groupInformStatus", {
        type: DataTypes.TINYINT,
        defaultValue: 1,
      })
    } catch (e) {
      console.log(e.message)
    }
  },
}
