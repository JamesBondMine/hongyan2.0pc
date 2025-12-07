import { createSlice, PayloadAction } from "@reduxjs/toolkit"

/**
 * Toast slice
 */
export const globalModalsSlice = createSlice({
  name: "globalModals",
  initialState: {
    sendFileConfirmationModalVisible: false,
    groupQrCodeModalVisible: false,
  },
  reducers: {
    updateSendFileConfirmationModalVisible(state, action: PayloadAction<boolean>) {
      state.sendFileConfirmationModalVisible = action.payload
    },
    updateShareGroupQrCodeModalVisible(state, action: PayloadAction<boolean>) {
      state.groupQrCodeModalVisible = action.payload
    },
  },
})

export const { updateSendFileConfirmationModalVisible, updateShareGroupQrCodeModalVisible } = globalModalsSlice.actions
