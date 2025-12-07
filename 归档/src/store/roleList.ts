import { createSlice } from "@reduxjs/toolkit"
import Storage from "store"

import { RoleConfigItem } from "~/services/java/biz-sdk/SystemService"

const USER_ROLE_CONFIG = "USER_ROLE_CONFIG"

export const roleListSlice = createSlice({
  name: "roleList",
  initialState: {
    roleListObj: {} as Record<string, RoleConfigItem>,
  },
  reducers: {
    set: (state, action) => {
      Storage.set(USER_ROLE_CONFIG, action.payload)
      state.roleListObj = action.payload
    },
    clear: (state) => {
      Storage.remove(USER_ROLE_CONFIG)
      state.roleListObj = {}
    },
  },
})

export const { set: setRoleList, clear: clearRoleList } = roleListSlice.actions
