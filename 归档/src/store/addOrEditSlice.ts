import { createSlice, PayloadAction } from "@reduxjs/toolkit"

/**
 * Toast slice
 */
export const addOrEditSlice = createSlice({
  name: "addOrEditModals",
  initialState: {
    sendFileAddOrEditVisible: false,
  },
  reducers: {
    updateSendFileAddOrEditVisible(state, action: PayloadAction<boolean>) {
      state.sendFileAddOrEditVisible = action.payload
    },
  },
})

export const { updateSendFileAddOrEditVisible } = addOrEditSlice.actions
