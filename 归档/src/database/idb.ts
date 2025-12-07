import { deleteDB, IDBPDatabase, openDB, OpenDBCallbacks } from "idb"

import type { EntityDictionary, EntityId, EntityUpdate, IEntity } from "~/utils"

import type { IDatabase, IDatabaseStore } from "./types"

/**
 * 对象储存接口的缓存
 */
const storeCache: Record<string, IDatabaseStore<unknown>> = {}

/**
 * 获取数据库对象储存的接口
 *
 * @param idbPromise idb 管理的 IndexedDB 对象的 Promise
 * @param dbName 数据库名称
 * @param storeName 数据库对象储存的名称
 * @returns 数据库对象储存的接口
 */
const getStore = <T extends IEntity>(
  idbPromise: Promise<IDBPDatabase>,
  dbName: string,
  storeName: string,
): IDatabaseStore<T> => {
  const key = `${dbName}-${storeName}`

  if (storeCache[key]) {
    return storeCache[key] as IDatabaseStore<T>
  }

  const getIds = async () => (await (await idbPromise).getAllKeys(storeName)) as EntityId[]
  const getEntities = async () =>
    (await (await idbPromise).getAll(storeName)).reduce<EntityDictionary<T>>(
      (entities, next) => ({ ...entities, [next.id]: next }),
      {},
    )
  const getEntitiesByIndex = async (index: string, value: EntityId) =>
    (await (await idbPromise).getAllFromIndex(storeName, index, value)).reduce<EntityDictionary<T>>(
      (entities, next) => ({ ...entities, [next.id]: next }),
      {},
    )
  const getAll = async () => (await idbPromise).getAll(storeName)
  const getTotal = async () => (await idbPromise).count(storeName)
  const getById = async (id: EntityId) => (await idbPromise).get(storeName, id)

  let operationQueue: Promise<void> = Promise.resolve()

  const dispatchOperation = async (operation: () => Promise<void>) => {
    operationQueue = operationQueue.then(operation)
  }

  const setOneImpl = async (entity: T) => {
    await (await idbPromise).put(storeName, entity, entity.id)
  }
  const setOne = async (entity: T) => dispatchOperation(async () => setOneImpl(entity))
  const setAll = async (entities: T[]) =>
    dispatchOperation(async () => {
      await Promise.all(entities.map(async (entity) => setOneImpl(entity)))
    })

  const addOneImpl = async (entity: T) => {
    if (await getById(entity.id)) {
      return
    }

    await setOne(entity)
  }
  const addOne = async (entity: T) => dispatchOperation(async () => addOneImpl(entity))
  const addMany = async (entities: T[]) =>
    dispatchOperation(async () => {
      await Promise.all(entities.map(async (entity) => addOneImpl(entity)))
    })

  const removeOneImpl = async (id: EntityId) => {
    await (await idbPromise).delete(storeName, id)
  }
  const removeOne = async (id: EntityId) => dispatchOperation(async () => removeOneImpl(id))
  const removeMany = async (ids: EntityId[]) =>
    dispatchOperation(async () => {
      await Promise.all(ids.map((id) => void removeOneImpl(id)))
    })
  const removeAll = async () => dispatchOperation(async () => (await idbPromise).clear(storeName))

  const updateOneImpl = async (update: EntityUpdate<T>) => {
    const entity = await getById(update.id)

    if (!entity) {
      return
    }

    await setOneImpl({ ...entity, ...update.changes })

    if (update.changes.id !== undefined && update.changes.id !== update.id) {
      await removeOneImpl(update.id)
    }
  }
  const updateOne = async (update: EntityUpdate<T>) => dispatchOperation(async () => updateOneImpl(update))
  const updateMany = async (updates: EntityUpdate<T>[]) =>
    dispatchOperation(async () => {
      await Promise.all(updates.map((update) => void updateOneImpl(update)))
    })

  const upsertOneImpl = async (entity: T) => setOneImpl({ ...(await getById(entity.id)), ...entity })
  const upsertOne = async (entity: T) => dispatchOperation(async () => upsertOneImpl(entity))
  const upsertMany = async (entities: T[]) =>
    dispatchOperation(async () => {
      await Promise.all(entities.map((entity) => void upsertOneImpl(entity)))
    })

  storeCache[key] = {
    getIds,
    getEntities,
    getEntitiesByIndex,
    getAll,
    getTotal,
    getById,
    setOne,
    setAll,
    addOne,
    addMany,
    removeOne,
    removeMany,
    removeAll,
    updateOne,
    updateMany,
    upsertOne,
    upsertMany,
  }

  return storeCache[key] as IDatabaseStore<T>
}

/**
 * 初始化数据库的 IndexedDB 实现
 *
 * @param dbName 数据库名称
 * @param dbVersion 打开的数据库的版本
 * @param onMigration 数据库迁移回调函数
 * @returns 数据库接口
 */
export const initDB = (dbName: string, dbVersion: number, onMigration: OpenDBCallbacks<unknown>["upgrade"]) => {
  const idbPromise = openDB(dbName, dbVersion, { upgrade: onMigration })

  const db: IDatabase = {
    store(storeName) {
      return getStore(idbPromise, dbName, storeName)
    },
    destroy() {
      void deleteDB(dbName)
    },
  }

  return db
}
