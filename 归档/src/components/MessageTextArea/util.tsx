import { EntityId } from "@reduxjs/toolkit"
import { createContext } from "react"

import { DetailedGroupMember } from "~/hooks"
export type FormatGroupMember =
  | {
      id: number
      nickname: string
      username: string
      avatar?: string
      remarks?: string
    }
  | GroupMember
export type AtGroupMemberContextType = {
  isGroup?: boolean
  pickerWidth: number
  groupId?: EntityId
  formatGroupMembers: FormatGroupMember[]
  onConfirmMember?: (member: GroupMember) => void
}
export const AtGroupMemberContext = createContext<AtGroupMemberContextType>({ pickerWidth: 0, formatGroupMembers: [] })

export type GroupMember = Pick<DetailedGroupMember, "id" | "nickname" | "userNickname"> & { avatar?: string }

export type MessageRefType = {
  content: string
  isAt: boolean
  atRecord: Record<string, string>
}

export const ALL_MEMBERS_ID = "-1"
