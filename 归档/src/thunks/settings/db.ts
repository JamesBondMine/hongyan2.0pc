import { createAsyncThunk } from "@reduxjs/toolkit"
import Storage from "store"

import { DEFAULT_SETTINGS, Setting, SettingId, User } from "~/entities"
import { session } from "~/session"
import type { EntityId } from "~/utils"

export const getSettingsDatabase = () => session.objectStore<Setting>(session.userId, "settings")

/**
 * 加载设置项的 thunk
 */
export const loadSetting = createAsyncThunk<Setting | undefined, SettingId>("settings/loadSetting", async (id) => {
  let userSettingConfig: Setting | undefined = await getSettingsDatabase()?.getById(id)

  if (!userSettingConfig) {
    userSettingConfig = { id, value: (DEFAULT_SETTINGS as Record<string, unknown>)[id] }

    // 如果本地没有选择，则使用数据库内存储的语言，如果还没有，则使用系统语言
    if (id == "languageKey") {
      userSettingConfig.value = Storage.get("language") || "system"
    }
  }

  return userSettingConfig
})

/**
 * 加载黑名单列表用户 ID 列表的thunk
 */
export const loadBlockListFriend = createAsyncThunk<EntityId[]>("settings/loadBlockListFriend", async (_never, api) => {
  const setting = await getSettingsDatabase()?.getById("blockListFriend")

  if (!setting) {
    return api.rejectWithValue("")
  }

  return setting.value as EntityId[]
})

/**
 * 加载好友 列表的 thunk
 */
export const loadFriends = createAsyncThunk<User[]>("settings/loadFriends", async (_never, api) => {
  const setting = await getSettingsDatabase()?.getById("friends")

  if (!setting) {
    return api.rejectWithValue("")
  }

  return setting.value as User[]
})

/**
 * 加载消息队列的 thunk
 */
export const loadMessagesQueue = createAsyncThunk<Record<EntityId, number>>(
  "settings/loadMessagesQueue",
  async (_never, api) => {
    const setting = await getSettingsDatabase()?.getById("messagesQueue")

    if (!setting) {
      return api.rejectWithValue("")
    }

    return setting.value as Record<EntityId, number>
  },
)
