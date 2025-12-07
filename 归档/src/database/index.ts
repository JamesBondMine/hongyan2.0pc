import { initDB as initDBForIndexedDB } from "./idb"
import type { InitDBFunction } from "./types"

export * from "./types"

/**
 * 初始化数据库
 */
const initDB: InitDBFunction = (dbName, dbVersion, onMigration) => {
  return initDBForIndexedDB(dbName, dbVersion, (database, oldVersion) => {
    onMigration("IDB", database, oldVersion, dbVersion)
  })
}

export { initDB }
