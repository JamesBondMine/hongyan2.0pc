// eslint-disable-next-line @typescript-eslint/no-var-requires
const { DataTypes } = require("sequelize")

module.exports = {
  up: async (queryInterface) => {
    try {
      // usersDBs 表中添加nicknameSort
      await queryInterface.addColumn("usersDBs", "nicknameSort", {
        type: DataTypes.STRING,
        allowNull: true,
        defaultValue: null,
      })

      // 删除users表中的增量时间
      await queryInterface.bulkDelete("syncTimeDBs", { syncTable: "usersDB" }, {})
    } catch (e) {
      console.log(e.message)
    }
  },
}
