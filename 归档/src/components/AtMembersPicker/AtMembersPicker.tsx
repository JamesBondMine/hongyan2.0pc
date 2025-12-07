import React, { useCallback, useContext } from "react"

import { Popup, PopupAnchor } from "~/system"

import { AtGroupMemberContext, AtGroupMemberContextType } from "../MessageTextArea/util"

import { AtMembersMenu } from "./AtMembersMenu"

/**
 * @成员 选择器属性，可传入除 PopupAnchor 所包含的属性和 children 外的 Popup 的属性
 */
export type GroupMemberPickerProps = {
  // 锚定点
  anchor?: PopupAnchor
  // 设置锚定点的函数（仅取消设置）
  setAnchor(value: undefined): void
} & Omit<React.ComponentProps<typeof Popup>, keyof PopupAnchor | "children">

/**
 * @群成员 选择器
 *
 */
export const AtMembersPicker: React.FC<GroupMemberPickerProps> = ({ anchor, setAnchor, ...popupProps }) => {
  const { pickerWidth } = useContext<AtGroupMemberContextType>(AtGroupMemberContext)
  const onClickAway = useCallback(() => setAnchor(undefined), [setAnchor])
  const { formatGroupMembers } = useContext<AtGroupMemberContextType>(AtGroupMemberContext)

  if (!formatGroupMembers.length) return null

  return (
    <Popup
      display="flex"
      flexDirection="column"
      flexWrap="nowrap"
      width={pickerWidth}
      boxSizing="border-box"
      border={1}
      borderColor="atMemberMenu.borderColor"
      borderRadius={10}
      typography="smaller"
      bgcolor="atMemberMenu.background"
      anchorX={anchor?.anchorX || 0}
      anchorY={anchor?.anchorY || 0}
      offsetY={-8}
      placementX="LEFT"
      placementY="TOP"
      style={{ display: anchor ? undefined : "none" }} // 仅隐藏以防止 unmount 导致的重新渲染影响性能
      onClickAway={onClickAway}
      {...popupProps}
    >
      <AtMembersMenu />
    </Popup>
  )
}
