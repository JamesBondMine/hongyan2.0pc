import { max } from "lodash"
import { useMemo } from "react"
import { useTranslation } from "react-i18next"
import Storage from "store"

import { ContextMenuItem } from "~/components"
import { OssStorage, DEFAULT_FRIEND_ID } from "~/constant"
import { Message, parseConversationId } from "~/entities"
import { useDetailedGroupMemberRecord } from "~/hooks"
import { CONVERSATION_TYPE } from "~/proto"
import { session } from "~/session"
import { popupModule, setRecallConfirmationModal } from "~/StateManager"

type Props = {
  message: Message
}

export function RecallMenuItem(props: Props) {
  const { message } = props

  const { t } = useTranslation()

  const [, targetId] = parseConversationId(message.conversationId)
  const detailedGroupMemberRecord = useDetailedGroupMemberRecord(message.conversationId)

  const initAppData = Storage.get(OssStorage.HTTP_NETWORK) ? Storage.get(OssStorage.HTTP_NETWORK).data : null

  const { groupMangerMessageRecallTime, messageRecallTime } = initAppData || {}
  const isRecall = useMemo(() => {
    //判断文件助手不受消息撤回的限制
    if (message.targetId === DEFAULT_FRIEND_ID.FILE_ASSISTANT) {
      return true
    }

    // 当前时间，含服务器时间差
    const currentTime = new Date().getTime() + Number(localStorage.getItem("DifferenceTime") || "0")
    // 配置中 限制撤回的时间
    const messageMillisecondsRecallTime = Number(messageRecallTime || "0") * 60 * 1000

    // 自己的消息撤回 在全局配置中控制
    if (message.fromUserId === session.userId) {
      // 对于群消息，管理员不受时间限制
      if (message.conversationType === CONVERSATION_TYPE.GROUP) {
        const currentUser = (detailedGroupMemberRecord && detailedGroupMemberRecord[session.userId]) || {}

        if (currentUser.role && currentUser.role !== "MEMBER") {
          return true
        }
      }

      if (Math.max(currentTime - message.timestamp, 0) < messageMillisecondsRecallTime) {
        return true
      }

      return false
    }

    // 在群中，且开启配置后
    if (message.conversationType === CONVERSATION_TYPE.GROUP && groupMangerMessageRecallTime === "1") {
      const currentUser = (detailedGroupMemberRecord && detailedGroupMemberRecord[session.userId]) || {}
      const sendUser = (detailedGroupMemberRecord && detailedGroupMemberRecord[message.fromUserId]) || {}

      //  群主撤回任何消息
      if (currentUser.role === "OWNER") return true

      // 群主的消息，只有自己可以撤回
      if (sendUser.role === "OWNER") return false

      // 管理员 撤回非管理员的
      if (["ADMIN"].includes(currentUser.role) && !["ADMIN"].includes(sendUser.role)) return true
    }

    return false
  }, [detailedGroupMemberRecord, message, groupMangerMessageRecallTime])

  function onClickRecall() {
    popupModule.dispatch(setRecallConfirmationModal(message.id))
  }

  if (!isRecall) return null

  return <ContextMenuItem onClick={onClickRecall}>{t("撤回")}</ContextMenuItem>
}
