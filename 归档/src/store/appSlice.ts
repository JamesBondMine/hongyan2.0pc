import { createSlice } from "@reduxjs/toolkit"
import type { PayloadAction } from "@reduxjs/toolkit"

import { PLATFORM_MOBILE_WIDTH } from "~/constant/common"

export const appSlice = createSlice({
  name: "app",
  initialState: {
    isPlatformMobile: document.body.clientWidth < PLATFORM_MOBILE_WIDTH,
  },
  reducers: {
    setPlatform(state, action: PayloadAction<boolean>) {
      state.isPlatformMobile = action.payload
    },
  },
})

export const { setPlatform } = appSlice.actions
