import React from "react"

import { MessageStatusIndicator } from "~/components"
import { DetailedMessage } from "~/hooks"
import { CONVERSATION_TYPE } from "~/proto"
import { MESSAGE_STATUS } from "~/services/java/biz-sdk/MessageService"
import { Grid } from "~/system"
import { isNotDeleteOrRecall } from "~/utils"
import { isCurrentUser } from "~/utils/isCurrentUser"

/**
 * MessageStatusIndicatorWrapper 组件的 Props。
 */
type Props = {
  /** 会话类型。 */
  conversationType: CONVERSATION_TYPE
  /** 最新的详细消息。 */
  latestDetailedMessage: DetailedMessage
}

/**
 * 为给定的消息渲染消息状态指示器的组件。
 *
 * @param conversationType - 会话类型。
 * @param latestDetailedMessage - 最新的详细消息。
 *
 * @returns 如果需要显示状态指示器，则返回该组件，否则返回 null。
 */
export const MessageStatusIndicatorWrapper: React.FC<Props> = ({ conversationType, latestDetailedMessage }) => {
  const { fromUserId, status, recallStatus } = latestDetailedMessage || {}
  const showStatusIndicator =
    isNotDeleteOrRecall(latestDetailedMessage) &&
    recallStatus !== MESSAGE_STATUS.RECALL &&
    conversationType === CONVERSATION_TYPE.FRIEND &&
    isCurrentUser(fromUserId)

  if (!showStatusIndicator) {
    return null
  }

  return (
    <Grid flexShrink={0}>
      <MessageStatusIndicator status={status} />
    </Grid>
  )
}
