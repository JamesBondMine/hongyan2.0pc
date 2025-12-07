import { Invitation } from "~/entities"

import { getOneSyncTime, upsertOneSyncTime } from "./syncTime"

export type LocalInvitationType = {
  hashKey: string
  // 请求状态 0: 申请中 1:已通过 2:已过期
  beStatus: number
  // 已读状态
  isRead?: number
  // 删除状态
  isDel?: number
}

// 插入单个，可插入，可更新
export async function upsertOneInvitation(data: LocalInvitationType) {
  if (window.__ELECTRON_CONTEXT_DB_BRIDGE__) {
    try {
      return await window.__ELECTRON_CONTEXT_DB_BRIDGE__.upsertOneInvitation(data)
    } catch (error) {
      return { message: `插入失败: ${error}`, success: false }
    }
  }
}

// 批量插入
export async function addManyInvitations(data: LocalInvitationType[]) {
  if (window.__ELECTRON_CONTEXT_DB_BRIDGE__) {
    try {
      return await window.__ELECTRON_CONTEXT_DB_BRIDGE__.addManyInvitations(data)
    } catch (error) {
      return { message: `批量插入失败: ${error}`, success: false }
    }
  }
}

// 批量更新
export async function updateManyInvitations(data: LocalInvitationType[]) {
  if (window.__ELECTRON_CONTEXT_DB_BRIDGE__) {
    try {
      return await window.__ELECTRON_CONTEXT_DB_BRIDGE__.updateManyInvitations(data)
    } catch (error) {
      return { message: `批量更新失败: ${error}`, success: false }
    }
  }
}

// 批量更新字段
export async function updateManyInvitationFields(data: Partial<LocalInvitationType>, hashKeys: string[]) {
  if (window.__ELECTRON_CONTEXT_DB_BRIDGE__) {
    try {
      return await window.__ELECTRON_CONTEXT_DB_BRIDGE__.updateManyInvitationFields(data, { hashKey: hashKeys })
    } catch (error) {
      return { message: `批量更新字段失败: ${error}`, success: false }
    }
  }
}

// 批量设置已读
export async function updateManyInvitationIsRead(invitations: Invitation[]) {
  return Promise.all(
    invitations.map(async ({ hashKey, beStatus }) => {
      await upsertOneInvitation({ hashKey, beStatus, isRead: 1 })
    }),
  )
}

// 获取单个
export async function getOneInvitationById(hashKey: string): Promise<LocalInvitationType | undefined> {
  if (window.__ELECTRON_CONTEXT_DB_BRIDGE__) {
    try {
      return await window.__ELECTRON_CONTEXT_DB_BRIDGE__.getOneInvitation({ hashKey }, [])
    } catch (error) {
      return undefined
    }
  }
}

// 批量获取对应数据
export async function getAllInvitationsByHashKey(hashKeys: string[]): Promise<LocalInvitationType[] | undefined> {
  return getAllInvitations({ hashKey: hashKeys })
}

// 批量获取
export async function getAllInvitations(where: any): Promise<LocalInvitationType[] | undefined> {
  if (window.__ELECTRON_CONTEXT_DB_BRIDGE__) {
    try {
      return await window.__ELECTRON_CONTEXT_DB_BRIDGE__.getAllInvitations(where, undefined, [])
    } catch (error) {
      return undefined
    }
  }
}

// 删除单个
export function deleteOneInvitation(invitation: Invitation) {
  const { hashKey, beStatus } = invitation

  return upsertOneInvitation({ hashKey, beStatus, isDel: 1 })
}

// 统计未读数量
export async function countUnReadInvitations() {
  if (window.__ELECTRON_CONTEXT_DB_BRIDGE__) {
    try {
      return await window.__ELECTRON_CONTEXT_DB_BRIDGE__.countInvitations({ beStatus: 0, isRead: 0 })
    } catch (error) {
      return 0
    }
  }

  return 0
}

// 设置列表增量更新时间
export function seInvitationsLatestSyncTime(syncTime: string) {
  return upsertOneSyncTime("invitationsDB", syncTime)
}

// 获取列表最新更新时间
export function getInvitationsLatestUpdateTime() {
  return getOneSyncTime("invitationsDB")
}
