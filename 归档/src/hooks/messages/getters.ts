import { useRequest } from "ahooks"
import _, { cloneDeep } from "lodash"
import { useCallback, useContext, useEffect, useMemo, useRef, useState } from "react"
import { useTranslation } from "react-i18next"

import { Conversation, Message, MessageSendFailedReason, MessageStatus, ReadStatus, TranslateMessage } from "~/entities"
import { useFlashToast } from "~/hooks"
import { AtMessageObject, CONVERSATION_TYPE } from "~/proto"
import { ConversationContext } from "~/Provider/ConversationProvider"
import { messages } from "~/services"
import { session } from "~/session"
import {
  clearMessageConversation,
  deleteStateConversationMessages,
  getContentTranslateConfigByConversationId,
  getConversationDBById,
  getGroupChatMembers,
  popupModule,
  setConversationMessages,
  setToggleTranslationConfigModal,
  translationText,
  updateConversationDB,
  usePopupModel,
} from "~/StateManager"
import { getMessageByIdDB, loadMessage, loadMessageDB } from "~/StateManager/Init/loadMessage"
import { messagesModule, useMessageModel } from "~/StateManager/messages/messageModule"
import { useAppSelector } from "~/store"
import { getTranslateMessagesDatabase } from "~/thunks/translateMessages"
import { customDispatchEvent, customEvents, EntityId, MessageType, wrapMessageContentUserId } from "~/utils"

/**
 * 返回会话中的草稿
 *
 * @returns 会话中的草稿
 */
export const useGetConversationDraft = () => {
  const { conversationsDrafts } = useContext(ConversationContext)

  return useCallback((id: EntityId) => conversationsDrafts?.[id] || "", [conversationsDrafts])
}

/**
 * 返回指定会话 id 的草稿字符串，并仅在该 id 的草稿真实变化时触发更新。
 */
export const useConversationDraft = (id: EntityId) => {
  const { conversationsDrafts } = useContext(ConversationContext)

  const [draft, setDraft] = useState(() => conversationsDrafts?.[id] || "")

  useEffect(() => {
    const next = conversationsDrafts?.[id] || ""

    if (next !== draft) setDraft(next)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [conversationsDrafts, id])

  return draft
}

/**
 * 根据 messageId 订阅本地此条消息的翻译
 *
 * @returns 翻译内容或 null
 */
export const useGetTranslationMessage = (id: EntityId) => {
  const messageMap = useMessageModel("translateMessageMap")
  const [translationDB, setTranslationDB] = useState<TranslateMessage>()

  const translation = messageMap[id]

  useEffect(() => {
    if (!translation) {
      getTranslationDB()
    }
  }, [id, translation])

  if (!id) return null

  async function getTranslationDB() {
    const res = await getTranslateMessagesDatabase()?.getById(id)
    setTranslationDB(res)
  }

  return translation || translationDB
}

export const useTranslationMessage = (messageId: EntityId, conversationId: EntityId) => {
  const { t } = useTranslation()
  const flashToast = useFlashToast()
  const translationMessage = useGetTranslationMessage(messageId)

  async function onTranslate(message: AtMessageObject) {
    if (translationMessage?.loading) {
      flashToast(t("正在翻译"))

      return
    }

    try {
      const contentTranslateConfig = getContentTranslateConfigByConversationId(conversationId)

      if (!contentTranslateConfig) {
        flashToast(t("请选择消息翻译的通道和语种"))
        popupModule.dispatch(setToggleTranslationConfigModal()) // bug 打开状态再点会关闭

        return
      }

      const { targetLang, channel } = contentTranslateConfig

      await translationText(message, messageId, { translationChannel: channel, translationLanguage: targetLang })
    } catch (error: any) {
      if (error.message === "通道未配置") {
        flashToast(t("请先去设置中配置翻译通道"))

        return
      }

      if (error.code === 40056) {
        flashToast(error.message)

        return
      }
    }
  }

  return { translationMessage, onTranslate }
}

/**
 * 返回消息队列记录
 *
 * @returns 消息队列记录
 */
export const useMessagesQueue = () => {
  return useMessageModel("messageQueue")
}

/**
 * 返回用于检查文件消息是否正在上传的函数
 *
 * @returns 用于检查文件消息是否正在上传的函数
 */
export const useIsFileMessageUploading = () => {
  const { fileMessagesQueue } = useContext(ConversationContext)

  return useCallback((id: EntityId) => fileMessagesQueue?.[id] !== undefined, [fileMessagesQueue])
}

/**
 * 返回用于获取消息状态的函数
 *
 * @returns 用于获取消息状态的函数
 */
export const useGetMessageStatus = () => {
  const messageQueue = useMessageModel("messageQueue")

  const { fileMessagesQueue } = useContext(ConversationContext)

  return useCallback(
    (id: EntityId, readStatus?: ReadStatus, messageFailed?: MessageStatus): MessageStatus => {
      const uploading = fileMessagesQueue?.[id] !== undefined || messageFailed === "SENDING"

      if (uploading) {
        return "SENDING"
      }

      const counter = messageQueue[id]

      if (counter !== undefined) {
        switch (counter) {
          case MessageSendFailedReason.NetWorkFailure:
            return MessageSendFailedReason.NetWorkFailure
          case MessageSendFailedReason.NotFriendFailure:
            return MessageSendFailedReason.NotFriendFailure
          case MessageSendFailedReason.BlockListFailure:
            return MessageSendFailedReason.BlockListFailure
          case MessageSendFailedReason.AccountCancellationsFailure:
            return MessageSendFailedReason.AccountCancellationsFailure
          default:
            return "SENDING"
        }
      }

      if (readStatus) {
        const { read, total } = readStatus

        return Math.round((read / total) * 100)
      }

      return 0
    },
    [fileMessagesQueue, messageQueue],
  )
}

/**
 * 收藏列表模态对话框
 *
 * @returns 消息详情模态对话框或 undefined
 */
export const useCollectDetailsModal = () => {
  const message = usePopupModel("collectDetailsModal")

  return { entity: message }
}

// 返回系统通知详情模态框
export const useSystemNotificationDateilModal = () => {
  const messageId = usePopupModel("systemNotificationDetailsModal")
  const messageMap = useMessageModel("messageMap")

  if (messageId) {
    return { entity: messageMap[messageId] }
  }
}

/**
 * 自定义 hook 用于获取当前会话的消息列表。
 *
 * @returns {Message[]} 当前会话的消息数组，按照时间排序。
 */
export function useStateConversationMessages(conversationId: EntityId) {
  const conversationMessages = useMessageModel("conversationMessages")

  return useMemo(() => {
    const stateConversationMessages = conversationMessages[conversationId] ?? {}
    // console.log("stateConversationMessages", stateConversationMessages)

    return stateConversationMessages
  }, [conversationId, conversationMessages])
}

export function useConversationMessageList(conversationId: EntityId): {
  conversationMessages: Message[]
  isLoading: boolean
  getFirstPageMessage: () => void
  getNextPageMessage: (pageNum?: number) => void
  loadPrevPageMessage: (sMsgId: string) => void
  loadNextPageMessage: (sMsgId: string) => void
  initialize: () => void
} {
  // 会话定位消息
  const locationMessage = useMessageModel("locationMessage")
  const conversationMessagesUpdateTime = useMessageModel("conversationMessagesUpdateTime")
  const stateConversationMessages = useStateConversationMessages(conversationId)
  const [currentMessageListNumber, setCurrentMessageListNumber] = useState<number>()
  const [messageList, setMessageList] = useState<Record<number, Message[]>>({ 1: [] })
  // 记录最后一条消息
  const [lastMessage, setLastMessage] = useState<Message>()

  const { run: loadMessageList, loading: loadMessageListLoading } = useRequest(loadMessage, {
    manual: true,
    defaultParams: [{ conversationId }],
    onSuccess(data, params) {
      const pageSize = params[0].pageSize || 50

      // 消息列表重连后,判断,最新的一页列表和 已经缓存的列表,是否连续
      if (data?.length && lastMessage && params[0].pageNumber === 1) {
        const msg = data?.find((messageItem) => messageItem.id === lastMessage?.id)

        if (!msg) {
          console.warn("不连续,需要处理")
          initialize()
          getFirstPageMessage()
        } else {
          console.log("连续不需要处理")
        }
      }

      if (data && pageSize === data.length) {
        // 列表中是否有 不是 DELETE 对消息
        const isShowMessages = data.some((messageItem) => {
          return messageItem.type !== MessageType.DELETE
        })

        // 若全部都为删除对消息 则进行递归下一页
        if (!isShowMessages) {
          getNextPageMessage()
        }
      }
    },
  })
  const { run: loadMessageListDB, loading: loadMessageListDBLoading } = useRequest(loadMessageDB, {
    manual: true,
    defaultParams: [{ conversationId }],
    onSuccess(data, params) {
      const pageNumber = params[0].pageNumber
      // console.log("SQL", data)

      if (pageNumber) {
        setMessageList((prevState) => ({ ...prevState, [pageNumber]: data }))
      }
    },
  })

  const getLoadMessageListDB = useMemo(() => {
    return _.debounce(loadMessageListDB, 200)
  }, [loadMessageListDB])

  const getLoadMessageList = useMemo(() => {
    return _.debounce(loadMessageList, 200)
  }, [loadMessageList])

  const currentConversationMessageList = useMemo<Message[]>(() => {
    // 服务端的 消息列表
    const serverMessageList = Object.values(stateConversationMessages)

    const allMessage = Object.values(messageList)
      .reduce((prevState, currentValue) => prevState.concat(currentValue), [])
      .concat(serverMessageList)

    const allMessageObj = allMessage.reduce<Record<EntityId, Message>>((previousValue, currentValue) => {
      if (previousValue[currentValue.id]) {
        previousValue[currentValue.id] = { ...previousValue[currentValue.id], ...currentValue }
      } else {
        previousValue[currentValue.id] = currentValue
      }

      return previousValue
    }, {})

    // 1. 过滤掉type为删除掉消息，缺失id掉消息 2.根据后端要求过滤掉相同msgId=> ackMsgId 的数据，
    const filterMessages = Object.values(allMessageObj).reduce<Record<EntityId, Message>>(
      (previousValue, currentValue) => {
        // 非独立打包，不展示红包消息
        if (!session.isShowWallet && currentValue.type === "RED_PACKET") {
          return previousValue
        }

        // 处理脏数据
        if (!("body" in currentValue) || !("conversationId" in currentValue)) {
          return previousValue
        }

        if (["DELETE"].includes(currentValue.type) || !currentValue.id) {
          // console.log("出现type为delete，或无Id的消息，将其丢掉", currentValue)

          return previousValue
        }

        // 判断消息为空时直接过滤掉
        if (currentValue.type === MessageType.TEXT && !currentValue.body?.content) {
          // console.log("出现type为TEXT，切无内容，将其丢掉", currentValue)

          return previousValue
        }

        // 过滤掉类型为撤回掉，消息体，从body中掉messageId判断
        if (currentValue.type === MessageType.RECALL && !currentValue?.body?.messageId) {
          return previousValue
        }

        // 过滤掉不是属于此会话掉消息
        if (currentValue.conversationId !== conversationId) {
          return previousValue
        }

        // 判断消息类型为空时，过滤
        if (!currentValue.type) {
          return previousValue
        }

        previousValue[currentValue.id] = currentValue

        return previousValue
      },
      {},
    )

    // 按时间和ID排序函数
    function customSort(a: Message, b: Message) {
      if (a.timestamp < b.timestamp) {
        return -1
      } else if (a.timestamp > b.timestamp) {
        return 1
      } else {
        // 数字太长有溢出
        return Number(String(a.ackMsgId).substr(5)) > Number(String(b.ackMsgId).substr(5)) ? 1 : -1
      }
    }

    const list = Object.values(filterMessages).sort(customSort)
    // console.log("🚀 ~ currentConversationMessageList ~ list:", list, messages, stateConversationMessages)

    if (list.length && serverMessageList.length) {
      setLastMessage(list[list.length - 1])
    }

    return list
  }, [stateConversationMessages, messageList])

  useEffect(() => {
    if (locationMessage) return

    getLoadMessageListDB({ conversationId, pageNumber: currentMessageListNumber })
  }, [conversationMessagesUpdateTime, currentMessageListNumber, locationMessage])

  // 加载定位消息上下数据
  const loadLocationMessageMore = async () => {
    if (!locationMessage) return

    const sMsgId = String(locationMessage.ackMsgId)

    try {
      await loadMessage({ conversationId, sMsgId, isThanMsgId: 1 })
      await loadMessage({ conversationId, sMsgId, isThanMsgId: 2 })
      messagesModule.dispatch(
        setConversationMessages(conversationId, { [locationMessage.id]: cloneDeep(locationMessage) }),
      )
    } catch (error) {
      console.log(error)
    }
  }

  useEffect(() => {
    setMessageList({ 1: [] })

    // 非消息定位时，分页加载数据
    if (!locationMessage) {
      setCurrentMessageListNumber(1)
    } else {
      // 重置页码
      setCurrentMessageListNumber(undefined)
      // 加载上下数据
      loadLocationMessageMore()
    }
  }, [conversationId, locationMessage])

  useEffect(() => {
    if (!currentMessageListNumber) return

    getLoadMessageList({ conversationId, pageNumber: currentMessageListNumber, pageSize: 50 })
  }, [currentMessageListNumber])

  useEffect(() => {
    const lastMessage = currentConversationMessageList.at(-1)

    if (lastMessage?.type !== "TEXT" && lastMessage?.type !== "FILE") {
      return
    }

    const updateConversationByMessageUpdate = async () => {
      // 根据会话ID查，是否一样，如果不一样直接覆盖
      const conversation = await getConversationDBById(conversationId)

      const time = lastMessage.timestamp - (conversation?.latestMessageTimestamp || 0)

      if (conversation?.latestMessageId !== lastMessage?.id && time >= 0) {
        updateConversationDB(conversationId, {
          latestMessageTimestamp: lastMessage.timestamp,
          latestMessageId: lastMessage.id,
        })
      }
    }

    updateConversationByMessageUpdate()
  }, [currentConversationMessageList.length, currentConversationMessageList.at(-1)])

  // 根据 smsgId 偏量查询，查询比 smsgId 小的消息
  function loadPrevPageMessage(sMsgId: string) {
    getLoadMessageList({ conversationId, sMsgId, isThanMsgId: 1 })
  }

  // 根据 smsgId 偏量查询 查询比 smsgId 大的消息
  function loadNextPageMessage(sMsgId: string) {
    getLoadMessageList({ conversationId, sMsgId, isThanMsgId: 2 })
  }

  // 分页获取下一页
  function getNextPageMessage(pageNumber?: number) {
    setCurrentMessageListNumber((prevState) => pageNumber || (prevState && Number(prevState) + 1))
  }

  // 获取第一页数据
  function getFirstPageMessage() {
    getLoadMessageList({ conversationId, pageNumber: 1, pageSize: 50 })
    getLoadMessageListDB({ conversationId, pageNumber: 1 })
  }

  // 初始化函数，重置内部数据
  function initialize() {
    setLastMessage(undefined)
    setMessageList({ 1: [] })
    setCurrentMessageListNumber(1)
    deleteStateConversationMessages(conversationId)
  }

  return {
    conversationMessages: currentConversationMessageList,
    isLoading: loadMessageListLoading || loadMessageListDBLoading,
    getFirstPageMessage,
    getNextPageMessage,
    loadPrevPageMessage,
    loadNextPageMessage,
    initialize,
  }
}

/**
 * 根据类型判断返回撤回消息
 *
 */
export const useRecallMessage = () => {
  const { t } = useTranslation()

  // 处理 friend 类型撤回消息
  const generateFriendRecallMessage = useCallback(
    (message: Message) => {
      return message?.fromUserId === session.userId ? t("自己撤回消息系统消息") : t("对方撤回消息系统消息")
    },
    [t],
  )
  // 处理 group 类型撤回消息
  const generateGroupRecallMessage = useCallback((message: Message) => {
    if (message.type === "RECALL" && message.fromUserId) {
      const messageSenderId = message.body.ext
      const messageSenderName = messageSenderId && getGroupChatMembers(messageSenderId as string)?.nickname
      const { role: roleType, nickname } = getGroupChatMembers(message.fromUserId as string) || {}
      const { role: selfRole } = getGroupChatMembers(session.userId as string) || {}

      const senderName = (message.senderName || "") as string

      // 若为空 则此条消息是 他本人或自己撤回的，显示逻辑不变
      if (!messageSenderId) {
        if (message.fromUserId === session.userId) {
          return t("自己撤回消息系统消息")
        } else {
          return t("群成员撤回消息系统消息", { member: wrapMessageContentUserId(nickname || senderName) })
        }
      } else {
        const messageSenderNameWrap = wrapMessageContentUserId(messageSenderName || senderName)
        const nicknameWrap = wrapMessageContentUserId(nickname || senderName)

        if (message.fromUserId === session.userId) {
          return t("您已撤回了某成员的消息", { member: messageSenderNameWrap })
        }

        if (messageSenderId === session.userId) {
          return t("您的消息已被撤回", { operator: nicknameWrap })
        }

        if (selfRole === "OWNER" && roleType === "ADMIN") {
          return t("管理员撤回消息系统消息", { member: messageSenderNameWrap, operator: nicknameWrap })
        } else {
          // @ts-ignore
          return t("操作人撤回了某成员的消息系统消息", { member: messageSenderNameWrap, operator: nicknameWrap })
        }
      }
    }

    return ""
  }, [])
  const generateReCallMessage = useCallback(
    (message: Message) => {
      if (message.conversationType === CONVERSATION_TYPE.FRIEND) {
        return generateFriendRecallMessage(message)
      } else if (message.conversationType === CONVERSATION_TYPE.GROUP) {
        return generateGroupRecallMessage(message)
      } else {
        return ""
      }
    },
    [generateFriendRecallMessage, generateGroupRecallMessage],
  )

  return {
    generateReCallMessage,
  }
}

/**
 * 获取当前媒体消息信息
 */
export const useMediaMessageInfo = () => {
  /**
   * 获取当前媒体消息信息
   * @param message 当前消息
   * @param maxHeight 当前展示消息的最大高度
   */
  // 转换 TODO  后期优化所有图片视频类型格式。
  type MessageConvert = {
    iImg?: string
    path?: string
    name?: string
    cImg?: string
    img?: string
    cWidth?: number
    width?: number
    cHeight?: number
    height?: number
    thumbnailPath?: string
    localPath?: string
  }

  const handleImageUrl = (messageBody: MessageConvert): string => {
    let str = ""

    if (messageBody.iImg && messageBody.iImg !== "null") {
      str = messageBody.iImg
    }

    const newStr = messageBody.thumbnailPath || str || messageBody.path || messageBody.name

    return newStr ? newStr : ""
  }

  // 返回显示地址
  const generateDisplayPath = ({
    messageBody,
    isVideo,
    isStickers,
  }: {
    messageBody: MessageConvert
    isVideo: boolean
    isStickers: boolean
  }) => {
    if (isVideo) {
      return messageBody.thumbnailPath || messageBody.cImg
    }

    if (isStickers) {
      return messageBody.img
    }

    // Gif 图片展示原图
    if (messageBody.name?.includes(".gif")) {
      return messageBody.thumbnailPath || messageBody.cImg || messageBody.path || messageBody.name
    }

    return handleImageUrl(messageBody)
  }

  const generateMediaMessageInfo = (message: Message, maxHeight: number) => {
    const isVideo = message.type === "VIDEO"
    const isStickers = message.type === "SRICKERS"
    const STICKERS_SIZE = 102
    const messageBody = message.body as MessageConvert
    const videoWidth = messageBody.cWidth || messageBody.width || (message as MessageConvert)?.cWidth
    const videoHeight = messageBody.cHeight || messageBody.height || (message as MessageConvert)?.height
    const originWidth = isVideo ? videoWidth : messageBody.width === 0 && isStickers ? STICKERS_SIZE : messageBody.width
    const originHeight = isVideo
      ? videoHeight
      : messageBody.height === 0 && isStickers
      ? STICKERS_SIZE
      : messageBody.height

    // 保证视频消息首页图片的宽高比例
    const formatHeight = Math.min(maxHeight, (originHeight as number) || 0)
    const formatWidth = ((originWidth as number) / (originHeight as number)) * formatHeight
    // 默认展示路径
    // const displayPath = isVideo
    //   ? messageBody.thumbnailPath || messageBody.cImg
    //   : isStickers
    //   ? messageBody.img
    //   : handleImageUrl(messageBody)
    const displayPath = generateDisplayPath({ messageBody, isVideo, isStickers })

    return {
      originWidth,
      originHeight,
      formatHeight,
      formatWidth,
      displayPath,
    }
  }

  return {
    generateMediaMessageInfo,
  }
}

export const useCurrentForwardCardMessage = () => useAppSelector((state) => state.messages.currentForwardCardMessage)

export const useCurrentGroupQrCodeMessage = () => useAppSelector((state) => state.messages.groupQrCodeMessage)

// @ts-ignore
export function useMessageById(messageId: string, conversationId?: string) {
  const [message, setMessage] = useState<Message>()
  const conversationMessages = useMessageModel("conversationMessages")
  const _prevMessageRef = useRef<Message | undefined>()

  const isSameMessage = (a?: Message, b?: Message) => {
    if (!a && !b) return true

    if (!a || !b) return false

    return (
      a.id === b.id &&
      a.timestamp === b.timestamp &&
      // these fields affect rendering in many places
      // compare messageFailed and recallStatus if present
      (a as any).messageFailed === (b as any).messageFailed &&
      (a as any).recallStatus === (b as any).recallStatus
    )
  }

  useEffect(() => {
    if (messageId && !["null", "undefined"].includes(messageId)) {
      getMessageById(messageId)
    } else {
      setMessage(undefined)
      _prevMessageRef.current = undefined
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [messageId])

  async function getMessageById(id: string) {
    try {
      if (conversationId) {
        // const res = await getConversationMessage(conversationId, id)
        const res = conversationMessages[conversationId]?.[id]

        if (res) {
          // only update when meaningful fields changed to avoid churned object references
          if (!_prevMessageRef.current || !isSameMessage(_prevMessageRef.current, res)) {
            setMessage(res)
            _prevMessageRef.current = res
          }

          return
        }
      }

      const results = await getMessageByIdDB(id)

      if (results) {
        if (!_prevMessageRef.current || !isSameMessage(_prevMessageRef.current, results)) {
          setMessage(results)
          _prevMessageRef.current = results

          return
        }
      } else {
        setMessage(undefined)
      }
    } catch (e) {
      console.log(e)
      setMessage(undefined)
    }
  }

  return message
}

export function useClearMsg() {
  return async (conversation: Conversation | undefined) => {
    if (!conversation) return

    await messages.clearMessage(conversation)
    // 清空本地消息
    messagesModule.dispatch(clearMessageConversation({ conversationId: conversation.id }))
    // 清空会话消息不再更新会话位置
    updateConversationDB(conversation.id, { latestMessageId: undefined })
    customDispatchEvent(customEvents.CLEAR_MESSAGE_LIST)
  }
}
