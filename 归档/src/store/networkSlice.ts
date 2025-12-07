import { createSlice, PayloadAction } from "@reduxjs/toolkit"

export const networkTipSlice = createSlice({
  name: "networkTip",
  initialState: {
    status: "on", // 网络状态
    longStatus: "on", // 长连接状态
  },
  reducers: {
    updateStatus(state, action: PayloadAction<"on" | "off">) {
      state.status = action.payload
    },
    updateLongStatus(state, action: PayloadAction<"on" | "off">) {
      state.longStatus = action.payload
    },
  },
})
