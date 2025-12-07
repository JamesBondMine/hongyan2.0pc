import { session } from "~/session"
import { currentUserIDBName } from "~/utils"
import { isElectronEnvironment } from "~/utils/electron"

/**
 * 初始化数据库的 SQLite 实现
 */
export const initSQLiteDB = async () => {
  if (isElectronEnvironment && window.__ELECTRON_CONTEXT_DB_BRIDGE__) {
    const name = currentUserIDBName(session.userId)
    console.log(name)
    const result = await window.__ELECTRON_CONTEXT_DB_BRIDGE__.openCurrentUserDB(name)
    console.log(result)
  }
}
