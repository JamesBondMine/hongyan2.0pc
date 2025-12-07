import type { EntityDictionary, EntityId, EntityUpdate, IEntity } from "~/utils"

/**
 * 数据库实现类型
 */
export type DatabaseImplementation = "IDB" | "SQLITE"

/**
 * 数据库迁移函数
 *
 * @param type 数据库实现类型
 * @param database 数据库实例
 * @param oldVersion 当前版本
 * @param newVersion 要迁移到的版本
 */
export type DatabaseMigrationFunction = (
  type: DatabaseImplementation,
  database: unknown,
  oldVersion: number,
  newVersion: number,
) => void

/**
 * 初始化数据库函数
 *
 * @param dbName 数据库名称
 * @param dbVersion 打开的数据库的版本
 * @param onMigration 数据库迁移回调函数
 * @returns 数据库接口
 */
export type InitDBFunction = (dbName: string, dbVersion: number, onMigration: DatabaseMigrationFunction) => IDatabase

/**
 * 数据库接口
 */
export interface IDatabase {
  /**
   * 获取数据库对象储存接口
   *
   * @param storeName 对象储存仓库名
   * @returns 数据库对象储存接口
   */
  store<T extends IEntity>(storeName: string): IDatabaseStore<T>

  /**
   * 销毁当前数据库
   */
  destroy(): void
}

/**
 * 数据库对象储存接口
 */
export interface IDatabaseStore<T> {
  /**
   * 获取所有实体的 ID
   *
   * @returns 所有实体的 ID
   */
  getIds(): Promise<EntityId[]>

  /**
   * 获取所有实体的记录
   *
   * @returns 所有实体的记录
   */
  getEntities(): Promise<EntityDictionary<T>>

  /**
   * 通过索引查询所有实体的记录
   *
   * @param index 索引字段
   * @param value 要查询的值
   * @returns 查询到所有实体的记录
   */
  getEntitiesByIndex(index: string, value: EntityId): Promise<EntityDictionary<T>>

  /**
   * 获取所有实体的列表
   *
   * @returns 所有实体的列表
   */
  getAll(): Promise<T[]>

  /**
   * 获取所有实体的总数
   *
   * @returns 所有实体的总数
   */
  getTotal(): Promise<number>

  /**
   * 根据 ID 获取实体
   *
   * @param id 实体 ID
   * @returns 获得到的实体，为空时返回 undefined
   */
  getById(id: EntityId): Promise<T | undefined>

  /**
   * 设置一个实体
   *
   * @param entity 实体对象
   */
  setOne(entity: T): Promise<void>

  /**
   * 设置所有的实体列表
   *
   * @param entities 实体对象列表
   */
  setAll(entities: T[]): Promise<void>

  /**
   * 添加一个实体
   *
   * @param entity 实体对象
   */
  addOne(entity: T): Promise<void>

  /**
   * 添加多个实体对象
   *
   * @param entities 实体对象列表
   */
  addMany(entities: T[]): Promise<void>

  /**
   * 根据 ID 删除一个实体
   *
   * @param id 实体 ID
   */
  removeOne(id: EntityId): Promise<void>

  /**
   * 根据 ID 列表删除多个实体
   *
   * @param ids 实体 ID 列表
   */
  removeMany(ids: EntityId[]): Promise<void>

  /**
   * 删除所有实体
   */
  removeAll(): Promise<void>

  /**
   * 更新一个实体
   *
   * @param update 所更新的实体 ID 和要更新的部分
   */
  updateOne(update: EntityUpdate<T>): Promise<void>

  /**
   * 更新多个实体
   *
   * @param updates 所更新的实体 ID 和要更新的部分的列表
   */
  updateMany(updates: EntityUpdate<T>[]): Promise<void>

  /**
   * 更新插入一个实体
   *
   * @param entity 实体对象
   */
  upsertOne(entity: T): Promise<void>

  /**
   * 更新插入多个实体
   *
   * @param entities 实体对象列表
   */
  upsertMany(entities: T[]): Promise<void>
}
