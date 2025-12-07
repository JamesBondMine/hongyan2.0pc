const { Umzug, SequelizeStorage } = require("umzug")

const migrationsUp = async (sequelize, glob = "") => {
  try {
    const tables = await sequelize.getQueryInterface().showAllTables()

    if (!tables.length) {
      return
    }

    const umzug = new Umzug({
      migrations: {
        glob: [glob, { cwd: __dirname }],
        resolve: ({ name, path, context }) => {
          const migration = require(path)

          return {
            name,
            up: async () => {
              try {
                return await migration.up(context)
              } catch (error) {
                console.log(`migrations ${name} up is completed?`)
                console.error("migrations up catch:", error?.message)
                return null
              }
            },
            down: async () => {
              try {
                return await migration.down(context)
              } catch (error) {
                console.log(`migrations ${name} undo is completed?`)
                console.error("migrations undo catch:", error?.message)
                return null
              }
            },
          }
        },
      },
      context: sequelize.getQueryInterface(),
      storage: new SequelizeStorage({ sequelize }),
      logger: undefined,
    })

    await umzug.up()
  } catch (error) {
    console.error("migrationsUp failed->", error)
  }
}

module.exports = {
  migrationsUp,
}
