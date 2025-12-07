// eslint-disable-next-line @typescript-eslint/no-var-requires
const { DataTypes } = require("sequelize")

module.exports = {
  up: async (queryInterface) => {
    try {
      await queryInterface.addColumn("groupChatMembersDBs", "activityScore", {
        type: DataTypes.NUMBER,
        defaultValue: 0,
      })

      await queryInterface.addColumn("groupChatsDBs", "isActiveEnabled", {
        type: DataTypes.TINYINT,
        defaultValue: 0,
      })
    } catch (e) {
      console.log(e.message)
    }
  },
}
