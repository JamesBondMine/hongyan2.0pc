export type SyncTimeType = {
  syncTable: string
  syncTime?: string
  renewalTime?: string
}

// 插入或更新增量时间
export async function upsertOneSyncTime(syncTable: string, syncTime: string) {
  if (window.__ELECTRON_CONTEXT_DB_BRIDGE__) {
    try {
      const res = await window.__ELECTRON_CONTEXT_DB_BRIDGE__.upsertOneSyncTime({ syncTable, syncTime })

      // console.log(res)
      return res
    } catch (error) {
      return { message: `插入或更新失败: ${error}`, success: false }
    }
  }
}

// 插入或更新时间
export async function upsertOneUpdateTime(syncTable: string, renewalTime: string) {
  if (window.__ELECTRON_CONTEXT_DB_BRIDGE__) {
    try {
      return await window.__ELECTRON_CONTEXT_DB_BRIDGE__.upsertOneSyncTime({ syncTable, renewalTime })
    } catch (error) {
      return { message: `插入或更新失败: ${error}`, success: false }
    }
  }
}

// 获取单个更新时间
export async function getOneSyncTime(syncTable: string): Promise<string | undefined> {
  if (window.__ELECTRON_CONTEXT_DB_BRIDGE__) {
    try {
      return await window.__ELECTRON_CONTEXT_DB_BRIDGE__.getOneSyncTime({ syncTable })
    } catch (error) {
      return undefined
    }
  }
}

// 删除更新时间
export async function deleteOneSyncTime(syncTable: string): Promise<{ message: string; success: boolean } | undefined> {
  if (window.__ELECTRON_CONTEXT_DB_BRIDGE__) {
    try {
      return await window.__ELECTRON_CONTEXT_DB_BRIDGE__.deleteManySyncTimes({ syncTable })
    } catch (error) {
      return { message: `删除失败: ${error}`, success: false }
    }
  }
}

// 重置更新时间
export async function resetSyncTime(): Promise<{ message: string; success: boolean } | undefined> {
  if (window.__ELECTRON_CONTEXT_DB_BRIDGE__) {
    try {
      return await window.__ELECTRON_CONTEXT_DB_BRIDGE__.resetSyncTime()
    } catch (error) {
      return { message: `重置失败: ${error}`, success: false }
    }
  }
}
