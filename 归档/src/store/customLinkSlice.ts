import { createSlice, PayloadAction } from "@reduxjs/toolkit"

/**
 * Toast slice
 */
export const customLinkSlice = createSlice({
  name: "customLinkModals",
  initialState: {
    sendFilecustomLinkVisible: false,
  },
  reducers: {
    updateSendFileCustomLinkVisible(state, action: PayloadAction<boolean>) {
      state.sendFilecustomLinkVisible = action.payload
    },
  },
})

export const { updateSendFileCustomLinkVisible } = customLinkSlice.actions
