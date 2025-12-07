import type React from "react"
import { useMemo } from "react"

import { Checkbox } from "~/components/Checkbox"
import { useMultipleSelectedMessages, useMultipleSelectVisible, useUpdateSelectedMessages } from "~/hooks"
import { Grid } from "~/system"
import { NormalMessage } from "~/utils/types"

/**
 * 接收到的消息卡片属性
 */
export type MessageCardIncomingProps = {
  // 头像节点
  avatarNode: React.ReactNode
  // 内容节点
  children: React.ReactNode
  // 姓名节点
  nameNode?: React.ReactNode
  // 群主/管理员标识
  roleNode?: React.ReactNode
  // 消息
  message: NormalMessage
}

/**
 * 接收到的消息卡片
 *
 * @param props 接收到的消息卡片属性
 * @returns 接收到的消息卡片节点
 */

// 不能多选的消息类型
const messageTypes = ["GAME_STICKERS", "CARD", "NET_CALL", "FORWARD", "GROUP_NOTIFICATION"]

export const MessageCardIncoming: React.FC<MessageCardIncomingProps> = ({
  nameNode,
  avatarNode,
  children,
  message,
  roleNode,
}) => {
  const selectedMessages = useMultipleSelectedMessages()
  const updateSelectedMessages = useUpdateSelectedMessages()
  const checked = useMemo(() => !!selectedMessages[message.id], [selectedMessages, message])
  const multipleSelectVisible = useMultipleSelectVisible()
  // const isMobile = useIsMobile()
  // 源代码 useStopPropagation 包裹后，导致点击会话信息阻止右侧弹窗折叠
  const toggleSelected = () => {
    if (messageTypes.includes(message.type)) return

    updateSelectedMessages(message, !checked)
  }

  if (!children) {
    return null
  }

  return (
    <Grid
      className="zero-message-card-incoming"
      container
      justifyContent="flex-start"
      flexWrap="nowrap"
      gap={6}
      px={20}
      pt={12}
      pb={20}
      bgcolor={multipleSelectVisible && checked ? "multipleSelect.selectBgColor" : ""}
      sx={{ cursor: multipleSelectVisible ? "pointer" : "" }}
      onClick={toggleSelected}
    >
      {multipleSelectVisible && !messageTypes.includes(message.type) ? <Checkbox checked={checked} mt={11.5} /> : null}
      <Grid container flexShrink={0} flexDirection={"column"}>
        {avatarNode}
      </Grid>
      <Grid flex={1} minWidth={0}>
        <Grid container>
          {roleNode && (
            <Grid container mb={4} mr={4}>
              {roleNode}
            </Grid>
          )}
          {nameNode && (
            <Grid container mb={4}>
              {nameNode}
            </Grid>
          )}
        </Grid>
        <Grid container flexGrow={1}>
          {children}
        </Grid>
      </Grid>
      {/* <Grid container flexShrink={0} minWidth={"10%"} /> */}
    </Grid>
  )
}
