import { DEFAULT_FRIEND_ID } from "~/constant"
import type { MessageStatus } from "~/entities"
import { useCurrentConversation, useMessageStatusTypeValidator } from "~/hooks"
import { Grid } from "~/system"
import { useTheme } from "~/theme"
import { useCurrentRoleConfigById } from "~/websocket/hooks/useCurrentUserRoleConfig"

import { ReactComponent as MessageStatusFailedIcon } from "./assets/icon-message-status-failed.svg"
import { ReactComponent as MessageStatusReadIcon } from "./assets/icon-message-status-read.svg"
import { ReactComponent as MessageStatusSendingIcon } from "./assets/icon-message-status-sending.svg"
import { ReactComponent as MessageStatusSentIcon } from "./assets/icon-message-status-sent.svg"

/**
 * 消息状态指示器属性，可传入 Grid 的属性
 */
export type MessageStatusIndicatorProps = {
  // 消息状态
  status?: MessageStatus
  // 指示器尺寸，默认 12px
  size?: number
} & React.ComponentProps<typeof Grid>

/**
 * 消息状态指示器
 *
 * @param props 消息状态指示器属性
 * @returns 消息状态指示器节点
 */
export const MessageStatusIndicator: React.FC<MessageStatusIndicatorProps> = ({ status, size = 12, ...gridProps }) => {
  const { theme } = useTheme()
  const iconColor = theme.palette.primary.main
  // const HTTP_NETWORK = Storage.get(OssStorage.HTTP_NETWORK)
  // const initAppData = HTTP_NETWORK?.data || null
  const currentConversation = useCurrentConversation()
  const messageStatusTypeValidator = useMessageStatusTypeValidator()
  const { roleConfig: showUserReadConfig } = useCurrentRoleConfigById("showUserRead")
  const { isNumberType, isLessZero } = messageStatusTypeValidator(status)

  if (status === undefined) {
    return null
  }

  const targetId = currentConversation?.targetId

  return (
    <Grid container alignItems="center" justifyContent="center" width={size} height={size} {...gridProps}>
      {showUserReadConfig?.configValue &&
        isNumberType &&
        !isLessZero &&
        (status >= 100 ? (
          targetId != DEFAULT_FRIEND_ID.FILE_ASSISTANT ? (
            <MessageStatusReadIcon />
          ) : (
            ""
          )
        ) : status === 0 ? (
          targetId != DEFAULT_FRIEND_ID.FILE_ASSISTANT ? (
            <MessageStatusSentIcon />
          ) : (
            ""
          )
        ) : (
          <Grid container position="relative" flexShrink={0} sx={{ "& svg circle": { stroke: iconColor } }}>
            <MessageStatusSentIcon />
            <Grid
              position="absolute"
              top={3}
              bottom={3}
              left={3}
              right={3}
              borderRadius="100%"
              sx={{ background: `conic-gradient(${iconColor} ${status}%, 0, transparent 100%)` }}
            />
          </Grid>
        ))}
      {(status as number) < 0 && <MessageStatusFailedIcon />}
      {status === "SENDING" && <MessageStatusSendingIcon />}
    </Grid>
  )
}
