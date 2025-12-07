import React from "react"

import { GroupSendingFragmentType } from "~/services/java/biz-sdk/type"

export type GroupSendingAssistantProps = {
  visibleOfGroupSendingSidebar: boolean
  closeGroupSendingSideBar: () => void
  setVisibleOfAddGroupSendingSidebar: (
    e:
      | Event
      | React.MouseEvent<Element, MouseEvent>
      | React.UIEvent<Element, UIEvent>
      | React.KeyboardEvent<Element>
      | React.FocusEvent
      | null,
    ...rest: any
  ) => void
}

export type GroupSendingContextType = {
  currentRecord?: GroupSendingFragmentType
  setCurrentRecord: (record?: GroupSendingFragmentType) => void
  visibleOfUserListSideBar: boolean
  setVisibleOfUserListSideBar: (flag: boolean) => void
  typeOfUserListSideBar: TypeOfUserListSideBar
  setTypeOfUserListSideBar: (flag: TypeOfUserListSideBar) => void
  visibleOfGroupSendingSidebar: boolean
  setVisibleOfAddGroupSendingSidebar: GroupSendingAssistantProps["setVisibleOfAddGroupSendingSidebar"]
  updateGroupSendingList: () => void
}

export enum TypeOfUserListSideBar {
  //  正常列表
  NORMAL = "normal",
  // 发送失败列表
  FAILURE = "failure",
}
