import { useCallback } from "react"

import { buildConversationId, Message } from "~/entities"
import { CONVERSATION_TYPE, ForbiddenUser, UpdateTranslateConfig } from "~/proto"
import { ScheduleDeleteMessage } from "~/proto/im_message"
import { session } from "~/session"
import {
  conversationModule,
  messagesModule,
  MessageTranslateConfig,
  popupModule,
  setForbiddenUserModal,
  setSendMessageTranslateConfig,
  updateMessage,
} from "~/StateManager"
import { operateUserInfoChangeModal } from "~/StateManager/Popup/processor"
import { customDispatchEvent, customEvents, EntityId, generateId } from "~/utils"

/**
 * 系统处理器自定义 Hook，用于处理各种系统事件。
 * @returns {{ handleForbiddenUser: Function }} 包含系统处理函数的对象
 */
export const useSystemHandler = () => {
  /**
   * 处理禁止用户事件的回调函数。
   * @param {ForbiddenUser} user 禁止用户事件对象
   */
  const handleForbiddenUser = useCallback(({ type, userId, message }: ForbiddenUser) => {
    // type （2: 账户；10：IP; 11: 设备; 7: 注销账号 13: 账号信息发生变化，请重新登录)
    // console.log(session.userId, type, message, "长链接")

    if ([2, 10, 11, 12].includes(type) && userId === session.userId) {
      // session.signOut()
      // window.location.pathname = "/login"
      popupModule.dispatch(setForbiddenUserModal({ userId: session.userId, type, message }))
    }

    if (type === 7 && userId === session.userId) {
      customDispatchEvent(customEvents.SIGN_OUT)
    }

    // 账号信息发生变化，请重新登录
    if (type === 13 && userId === session.userId) {
      operateUserInfoChangeModal(true)
    }
  }, [])

  // 更新当前会话 发送翻译配置，发送翻译存储在服务端，
  const handleUpdateTranslateConfig = useCallback((props: MessageTranslateConfig) => {
    if (props.level === 1) {
      conversationModule.dispatch(setSendMessageTranslateConfig([props]))
    }
  }, [])

  const handleonClearMessageConfig = useCallback((messageEvent: ScheduleDeleteMessage) => {
    // 单聊0 群聊1
    const { peerUid, chatType } = messageEvent
    const conversationId = buildConversationId(
      chatType === 0 ? CONVERSATION_TYPE.FRIEND : CONVERSATION_TYPE.GROUP,
      peerUid,
    )
    const id: EntityId = `NOTIFICATION-${generateId()}`
    const notificationMessage: Message = {
      id,
      targetId: peerUid,
      conversationId,
      fromUserId: session.userId,
      timestamp: new Date().getTime(),
      type: "NOTIFICATION",
      notification: true,
      body: {
        type: CONVERSATION_TYPE.FRIEND,
        event: {
          type: "FRIEND_MESSAGE_CLEAR_TIME",
          event: messageEvent,
        },
      },
    }

    if (chatType === 0) {
      messagesModule.dispatch(
        updateMessage({ conversationId, id: notificationMessage.id, properties: notificationMessage }),
      )
    }
  }, [])

  return {
    handleForbiddenUser,
    handleUpdateTranslateConfig,
    handleonClearMessageConfig,
  }
}
