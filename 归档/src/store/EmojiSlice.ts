import { createEntityAdapter, createSlice, EntityId, PayloadAction } from "@reduxjs/toolkit"

import { CallMode, CallRole, GroupCallAction, GroupCallParticipant, GroupCallStage, RtcConnection } from "~/proto"
import { EmojiListResponse } from "~/services/java/biz-sdk/EmojiService"

import { RootState } from "."

type emoDetailType = {
  id: number
  mesDetail: string
}
type State = {
  emoDetail: emoDetailType
  findYetUseList: EmojiListResponse
}
/**
 * 表情详情 slice
 */
export const EmojiSlice = createSlice({
  name: "emojiDetail",
  initialState: {
    emoDetail: { id: 0, mesDetail: "" },
    findYetUseList: [],
  } as State,
  reducers: {
    setEmojiDetail(state, action) {
      state.emoDetail = action.payload
    },
    setFindYetUseList(state, action) {
      console.log("action.payload", action.payload)
      console.log("setFindYetUseList", Array.isArray(action.payload))
      // TODO: 这里先做防御性代码，后续需要和后端确认返回值类型，BUG 信息:https://project.larksuite.com/pwz7vk/issue/detail/8375809
      state.findYetUseList = Array.isArray(action.payload) ? action.payload : []
    },
  },
  extraReducers: (builder) => {},
})

export const { setEmojiDetail, setFindYetUseList } = EmojiSlice.actions

export const selectEmoDetail = (state: RootState) => state.emojiDetail.emoDetail
export const getFindYetUseList = (state: RootState) => state.emojiDetail.findYetUseList
