import { ReadTagListItemType } from "~/services/java/biz-sdk/DialogServie"

// 队列任务类型
export enum TaskTypeEnum {
  // 会话设置已读
  ConversationReadTag = 1,
}

export type DBCallbakDataType<T> = {
  success: boolean
  message: string
  data: T
}

export type QueueTaskItemType = {
  id: number
  taskType: number
  taskParams: ReadTagListItemType
}

// 获取全部数据
export async function getAllQueueTask(where: { taskType: number }): Promise<QueueTaskItemType[] | undefined> {
  if (!window.__ELECTRON_CONTEXT_DB_BRIDGE__) return

  try {
    return await window.__ELECTRON_CONTEXT_DB_BRIDGE__.getAllQueueTask({ where })
  } catch (error) {
    console.log(error)

    return
  }
}

// 插入单个，可插入，可更新
export async function upsertOneQueueTask(
  data: Omit<QueueTaskItemType, "id">,
): Promise<DBCallbakDataType<QueueTaskItemType> | undefined> {
  if (!window.__ELECTRON_CONTEXT_DB_BRIDGE__) return

  try {
    return await window.__ELECTRON_CONTEXT_DB_BRIDGE__.upsertOneQueueTask(data)
  } catch (error) {
    console.log(error)

    return
  }
}

// 删除队列任务
export async function deleteDBQueueTask(where: { id?: number; taskType?: number }) {
  if (!window.__ELECTRON_CONTEXT_DB_BRIDGE__) return

  try {
    await window.__ELECTRON_CONTEXT_DB_BRIDGE__.deleteManyQueueTask(where)

    return true
  } catch (error) {
    console.log(error)

    return false
  }
}

// 重置队列任务
export async function resetDBQueueTask() {
  if (!window.__ELECTRON_CONTEXT_DB_BRIDGE__) return

  try {
    await window.__ELECTRON_CONTEXT_DB_BRIDGE__.resetQueueTask()

    return true
  } catch (error) {
    console.log(error)

    return false
  }
}
