import { createSlice, createEntityAdapter } from "@reduxjs/toolkit"

import type { CollectItem } from "~/services/java/biz-sdk/CollectService"
import { fetchCollectList } from "~/thunks"

/**
 * 收藏 entity adapter
 */
export const collectAdapter = createEntityAdapter<CollectItem>({
  selectId: (collect) => collect.collectId,
})

/**
 * 收藏 slice
 */
export const collectSlice = createSlice({
  name: "collect",
  initialState: collectAdapter.getInitialState({}),
  reducers: {},
  extraReducers: (builder) => {
    builder.addCase(fetchCollectList.fulfilled, (state, action) => {
      collectAdapter.setAll(state, action.payload)
    })
  },
})
