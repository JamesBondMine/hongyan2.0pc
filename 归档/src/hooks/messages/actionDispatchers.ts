import type { EntityId } from "@reduxjs/toolkit"
import { produce } from "immer"
import { useCallback, useContext } from "react"

import type { Message } from "~/entities"
import type { CardMessageObject } from "~/proto"
import { ConversationContext } from "~/Provider/ConversationProvider"
import {
  messagesSlice,
  updateCurrentForwardCardMessage,
  updateGroupQrCodeMessage,
  updateLatestGroupSendingMessage,
  useAppDispatch,
} from "~/store"
import { GroupQrCodeMessageProps, LatestGroupSendingMessageType } from "~/utils/types"

const { setMessage } = messagesSlice.actions

/**
 * 返回用于队列文件消息的函数
 *
 * @returns 用于队列文件消息的函数
 */
export const useEnqueueFileMessage = () => {
  const { enqueueFileMessage } = useContext(ConversationContext)

  return enqueueFileMessage
}

/**
 * 返回用于派发文件消息的函数
 *
 * @returns 用于派发文件消息的函数
 */
export const useDispatchFileMessage = () => {
  const { dispatchFileMessage } = useContext(ConversationContext)

  return dispatchFileMessage
}

/**
 * 返回用于完成文件消息的函数
 *
 * @returns 用于完成文件消息的函数
 */
export const useDequeueFileMessage = () => {
  const { dequeueFileMessage } = useContext(ConversationContext)

  return dequeueFileMessage
}
/**
 * 返回用于设置会话草稿的函数
 *
 * @returns 用于设置会话草稿的函数
 */
export const useDispatchConversationsDrafts = () => {
  const { dispatchConversationsDrafts } = useContext(ConversationContext)

  return dispatchConversationsDrafts
}

/**
 * 返回用于设置消息的函数
 *
 * @returns 用于设置消息的函数
 */
export const useSetMessage = () => {
  const dispatch = useAppDispatch()

  return useCallback((message: Message) => dispatch(setMessage(message)), [dispatch])
}

export const useDeleteMessages = () => {
  const { deleteMessages } = useContext(ConversationContext)

  return useCallback((ids: EntityId[]) => deleteMessages?.(ids), [deleteMessages])
}

export const useUpdateCurrentForwardCardMessage = () => {
  const dispatch = useAppDispatch()

  return (message?: CardMessageObject["body"]) => {
    dispatch(updateCurrentForwardCardMessage(message))
  }
}

export const useUpdateLatestGroupSendingMessage = () => {
  const dispatch = useAppDispatch()

  return (message?: LatestGroupSendingMessageType) => {
    dispatch(updateLatestGroupSendingMessage(message))
  }
}

export const useUpsertOneMessage = () => {
  const { setMessageMap, setConversationMessageMap, messageConversationMap } = useContext(ConversationContext)

  return (message: Message) => {
    const { id } = message

    if (!id) return

    setMessageMap((prev) =>
      produce(prev, (draft) => {
        draft[id] = {
          ...draft[id],
          ...message,
        }
      }),
    )
    const conversationId = messageConversationMap[id] || message?.conversationId

    if (conversationId) {
      setConversationMessageMap?.((prev) =>
        produce(prev, (draft) => {
          if (draft && draft[conversationId]) {
            if (id in draft[conversationId] || {}) {
              draft[conversationId][id] = {
                ...draft[conversationId][id],
                ...message,
              }
            } else {
              draft[conversationId][id] = message
            }
          }
        }),
      )
    }
  }
}

export const useUpdateGroupQrCodeMessage = () => {
  const dispatch = useAppDispatch()

  return (message?: GroupQrCodeMessageProps) => {
    dispatch(updateGroupQrCodeMessage(message))
  }
}
