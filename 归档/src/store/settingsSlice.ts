import { createEntityAdapter, createSlice, PayloadAction } from "@reduxjs/toolkit"

import type { Setting } from "~/entities"
import { getSettingsDatabase, loadSetting } from "~/thunks"
import { entityIdComparer } from "~/utils"

/**
 * 设置 entity adapter
 */
export const settingsAdapter = createEntityAdapter<Setting>({ sortComparer: entityIdComparer })

/**
 * 设置 slice
 */
export const settingsSlice = createSlice({
  name: "settings",
  initialState: settingsAdapter.getInitialState({ activeSection: "ACCOUNT_SECURITY" }),
  reducers: {
    set(state, action: PayloadAction<Setting>) {
      const entity = action.payload
      void getSettingsDatabase()?.upsertOne(entity)
      settingsAdapter.upsertOne(state, entity)
    },
    setActiveSection(state, action: PayloadAction<string>) {
      state.activeSection = action.payload
    },
    // 处理用户 注册绑定账户后，重新调用接口
    updateAccoutInfo(state, action: PayloadAction<boolean>) {
      const entity = action.payload
      console.log("entity", entity, state)
    },
  },
  extraReducers: (builder) => {
    builder.addCase(loadSetting.fulfilled, (state, action) => {
      if (!action.payload) {
        return
      }

      settingsAdapter.upsertOne(state, action.payload)
    })
  },
})
