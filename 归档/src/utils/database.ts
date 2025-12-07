import { deleteDB, IDBPDatabase } from "idb"
import Storage from "store"

import { OssStorage } from "~/constant"
import { initDB } from "~/database"

/**
 * 目标数据库版本
 */
export const TARGET_DATABASE_VERSION = 1

/**
 * IndexDB 数据库的迁移函数
 *
 * @param db idb 数据库实例
 * @param oldVersion 当前版本
 * @param newVersion 要迁移到的版本
 */
const migrateIDB = (db: IDBPDatabase, oldVersion: number, newVersion: number): void => {
  if (newVersion !== TARGET_DATABASE_VERSION) {
    throw new Error(`unsupported database version: ${TARGET_DATABASE_VERSION}`)
  }

  let currentVersion = oldVersion

  // 0 -> 1: 创建对象储存
  if (currentVersion === 0) {
    db.createObjectStore("settings")
    db.createObjectStore("users")
    db.createObjectStore("groups")
    db.createObjectStore("invitations")
    db.createObjectStore("conversations")
    db.createObjectStore("conversationMessages")
    db.createObjectStore("messages").createIndex("conversationId", "conversationId")
    db.createObjectStore("groupings")
    createTranslateMessagesDB(db)
    createConversationsSendMessageDB(db)
    currentVersion = 1
  }

  if (currentVersion !== TARGET_DATABASE_VERSION) {
    throw new Error(`failed to upgrade to target version ${newVersion}, current version: ${currentVersion}`)
  }
}

// 当前用户的 数据库名称
export function currentUserIDBName(userId: string) {
  const corporateNumber = Storage.get(OssStorage.CORPORATE_NUMBER) ?? ""
  // 特殊符号不能做为文件名
  const dbName = corporateNumber.replace(/[\\/:*?"<>|]/g, "_")

  return `zero-im-${dbName}-${userId}`
}

/**
 * 返回对应用户的应用数据库实例
 *
 * @param userId 用户 ID
 * @returns 应用数据库实例
 */
export const openDB = (userId: string) => {
  return initDB(currentUserIDBName(userId), 1, (type, db, oldVersion, newVersion) => {
    if (type === "SQLITE") {
      // 未来版本根据是否在 Tauri 里使用加密的 SQLite 数据库
      throw new Error("SQLite not implemented")
    }

    migrateIDB(db as IDBPDatabase, oldVersion, newVersion)
  })
}

/**
 * 删除给定用户的指定数据库。
 *
 * @param {string} userId - 用户的 ID。
 * @returns {Promise<void>} 在成功删除数据库时解析的 Promise。
 * @throws {Error} 如果删除数据库时出现错误。
 */
export const deletedDB = (userId: string) => {
  const corporateNumber = Storage.get(OssStorage.CORPORATE_NUMBER)
    ? JSON.parse(Storage.get(OssStorage.CORPORATE_NUMBER))
    : ""
  deleteDB(`zero-im-${corporateNumber}-${userId}`)
}

function createTranslateMessagesDB(db: IDBPDatabase) {
  const translateMessages = db.createObjectStore("translateMessages", { keyPath: "messageId" })
  translateMessages.createIndex("messageId", "messageId", { unique: true })
  translateMessages.createIndex("translateContent", "translateContent", { unique: false })
  translateMessages.createIndex("showStatus", "showStatus", { unique: false })
  translateMessages.createIndex("errorStatus", "errorStatus", { unique: false })
}

function createConversationsSendMessageDB(db: IDBPDatabase) {
  const translateMessages = db.createObjectStore("translateConversationSendMessage", { keyPath: "conversationId" })
  translateMessages.createIndex("conversationId", "conversationId", { unique: true })
  translateMessages.createIndex("translationChannel", "translationChannel", { unique: false })
  translateMessages.createIndex("translationLanguage", "translationLanguage", { unique: false })
  translateMessages.createIndex("translationStatus", "translationStatus", { unique: false })
}
