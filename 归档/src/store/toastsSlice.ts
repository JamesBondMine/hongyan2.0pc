import { createEntityAdapter, createSlice, PayloadAction } from "@reduxjs/toolkit"

import type { Toast } from "~/entities"
import { EntityId, entityIdComparer } from "~/utils"

/**
 * Toast entity adapter
 */
export const toastsAdapter = createEntityAdapter<Toast>({ sortComparer: entityIdComparer })

/**
 * Toast slice
 */
export const toastsSlice = createSlice({
  name: "toasts",
  initialState: toastsAdapter.getInitialState(),
  reducers: {
    setToast(state, action: PayloadAction<Toast>) {
      toastsAdapter.setOne(state, action.payload)
    },
    removeToast(state, action: PayloadAction<EntityId>) {
      toastsAdapter.removeOne(state, action.payload)
    },
  },
})
