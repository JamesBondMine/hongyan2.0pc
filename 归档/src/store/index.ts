import { configureStore } from "@reduxjs/toolkit"
import { TypedUseSelectorHook, useDispatch, useSelector } from "react-redux"

import { globalModalsSlice } from "~/store/globalModalSlice"
import { zeGoPhoneCallSlice } from "~/store/zeGoPhoneCallSlice"

import { addOrEditSlice } from "./addOrEditSlice"
import { appSlice } from "./appSlice"
import { collectSlice } from "./collectSlice"
import { conversationsSlice } from "./conversationsSlice"
import { customLinkSlice } from "./customLinkSlice"
import { EmojiSlice } from "./EmojiSlice"
import { groupCallSlice } from "./groupCallSlice"
import { groupsSlice } from "./groupsSlice"
import { invitationsSlice } from "./invitationsSlice"
import { loginSlice } from "./loginSlice"
import { messagesSlice } from "./messagesSlice"
import { multipleSelectSlice } from "./multipleSelectSlice"
import { networkTipSlice } from "./networkSlice"
import { phoneCallSlice } from "./phoneCallSlice"
import { quickApplicationsSlice } from "./quickApplicationsSlice"
import { roleListSlice } from "./roleList"
import { settingsSlice } from "./settingsSlice"
import { toastsSlice } from "./toastsSlice"
import { usersSlice } from "./usersSlice"

/**
 * 全局 store，由 main.tsx 配置
 */
export const store = configureStore({
  reducer: {
    conversations: conversationsSlice.reducer,
    groups: groupsSlice.reducer,
    invitations: invitationsSlice.reducer,
    login: loginSlice.reducer,
    messages: messagesSlice.reducer,
    settings: settingsSlice.reducer,
    toasts: toastsSlice.reducer,
    users: usersSlice.reducer,
    phoneCall: phoneCallSlice.reducer,
    zeGoPhoneCall: zeGoPhoneCallSlice.reducer,
    groupCall: groupCallSlice.reducer,
    globalModals: globalModalsSlice.reducer,
    multipleSelect: multipleSelectSlice.reducer,
    collect: collectSlice.reducer,
    quickApplications: quickApplicationsSlice.reducer,
    customLinks: customLinkSlice.reducer,
    addOrEdit: addOrEditSlice.reducer,
    networkTip: networkTipSlice.reducer,
    emojiDetail: EmojiSlice.reducer,
    app: appSlice.reducer,
    roleList: roleListSlice.reducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      immutableCheck: false,
      serializableCheck: false,
    }),
})

/**
 * 根状态类型
 */
export type RootState = ReturnType<typeof store.getState>

/**
 * 用以获取 selector 的 hook
 */
export const useAppSelector: TypedUseSelectorHook<RootState> = useSelector

/**
 * Store 的 dispatch 类型
 */
export type AppDispatch = typeof store.dispatch

/**
 * 用以获取 store dispatcher 的 hook
 */
export const useAppDispatch: () => AppDispatch = useDispatch

export * from "./collectSlice"
export * from "./conversationsSlice"
export * from "./groupCallSlice"
export * from "./groupsSlice"
export * from "./invitationsSlice"
export * from "./loginSlice"
export * from "./messagesSlice"
export * from "./multipleSelectSlice"
export * from "./phoneCallSlice"
export * from "./quickApplicationsSlice"
export * from "./settingsSlice"
export * from "./toastsSlice"
export * from "./usersSlice"
export * from "./zeGoPhoneCallSlice"
export * from "./customLinkSlice"
export * from "./addOrEditSlice"
export * from "./networkSlice"
