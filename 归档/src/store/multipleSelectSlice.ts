import { createSlice, EntityId, PayloadAction } from "@reduxjs/toolkit"
import { cloneDeep } from "lodash"

import { Message } from "~/entities"
import { MultipleRewardType, NormalMessage } from "~/utils/types"

type State = {
  selectedMessages: Record<string, Message>
  multipleSelectVisible: boolean
  multipleDeleteModalVisible: boolean
  multipleRewardType: MultipleRewardType
  multipleDeepLength: number
}
/**
 * 多选 slice
 */
export const multipleSelectSlice = createSlice({
  name: "settings",
  initialState: {
    selectedMessages: {},
    multipleSelectVisible: false,
    multipleDeleteModalVisible: false,
    multipleRewardType: MultipleRewardType.ITEM_BY_ITEM,
    // 转发层级， 3层以上不再显示转发消息内容
    multipleDeepLength: 0,
  } as State,
  reducers: {
    updateMultipleSelectVisible(state, action: PayloadAction<boolean>) {
      state.multipleSelectVisible = action.payload
    },
    updateMultipleDeleteModalVisible(state, action: PayloadAction<boolean>) {
      state.multipleDeleteModalVisible = action.payload
    },
    updateSelectedMessages(
      state,
      action: PayloadAction<{
        checked: boolean
        message: NormalMessage
      }>,
    ) {
      const { checked, message } = action.payload
      const tempObj = cloneDeep(state.selectedMessages) || {}
      const { id } = message

      if (checked) {
        tempObj[id] = message
      } else {
        if (tempObj[id]) {
          delete tempObj[id]
        }
      }

      state.selectedMessages = tempObj
    },
    resetSelectedMessages(state, { payload = [] }: PayloadAction<NormalMessage[] | undefined>) {
      state.selectedMessages = payload.reduce<Record<EntityId, NormalMessage>>((all, cur) => {
        all[cur.id] = cur

        return all
      }, {})
    },
    updateMultipleRewardType(state, action: PayloadAction<MultipleRewardType>) {
      state.multipleRewardType = action.payload
    },
    updateMultipleDeepLength(state, action: PayloadAction<number>) {
      state.multipleDeepLength = action.payload
    },
  },
})
export const {
  updateMultipleSelectVisible,
  updateSelectedMessages,
  updateMultipleDeleteModalVisible,
  resetSelectedMessages,
  updateMultipleRewardType,
  updateMultipleDeepLength,
} = multipleSelectSlice.actions
