import React, { useCallback } from "react"

import { Popup, PopupAnchor } from "~/system"

import { SendFileMenu } from "./SendFileMenu"

/**
 * 发送文件类型 选择器属性，可传入除 PopupAnchor 所包含的属性和 children 外的 Popup 的属性
 */
export type SendFilePickerProps = {
  // 锚定点
  anchor?: PopupAnchor
  // 设置锚定点的函数（仅取消设置）
  setAnchor(value: undefined): void
  // 选择 媒体文件 点击
  onMediaClick: () => void
} & Omit<React.ComponentProps<typeof Popup>, keyof PopupAnchor | "children">

/**
 * 发送文件 选择器
 *
 * @param params sendfile 选择器属性
 * @returns sendfile 选择器节点
 */
export const SendFilePicker: React.FC<SendFilePickerProps> = ({ anchor, setAnchor, onMediaClick, ...popupProps }) => {
  const onClickAway = useCallback(() => setAnchor(undefined), [setAnchor])

  return (
    <Popup
      display="flex"
      flexDirection="column"
      flexWrap="nowrap"
      width={100}
      boxSizing="border-box"
      border={1}
      borderColor="sendFilePicker.borderColor"
      borderRadius={10}
      typography="fileMessageFragmentFileSize"
      bgcolor="sendFilePicker.background"
      style={{
        display: anchor ? undefined : "none",
        right: "40px",
        bottom: "80px",
        left: "auto",
        top: "auto",
      }} // 仅隐藏以防止 unmount 导致的重新渲染影响性能
      onClickAway={onClickAway}
      {...popupProps}
    >
      <SendFileMenu onMediaClick={onMediaClick} />
    </Popup>
  )
}
