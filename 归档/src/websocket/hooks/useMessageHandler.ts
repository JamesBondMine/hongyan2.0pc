import { ReadyState } from "ahooks/lib/useWebSocket"
import { produce } from "immer"
import { cloneDeep } from "lodash"
import { useCallback, useContext, useEffect, useRef, useState } from "react"
import { useTranslation } from "react-i18next"
import Storage from "store"

import AccountCalcellationIcon from "~/components/assets/icon-account-cancellation.svg"
import { OssStorage } from "~/constant"
import {
  buildConversationId,
  FileMessageType,
  Message,
  MessageSendFailedReason,
  parseConversationId,
  parseConversationIdFromACKMessageId,
  User,
  UserDisableStatus,
} from "~/entities"
import {
  useCreateGroupConversation,
  useCurrentConversation,
  useDequeueFileMessage,
  useDispatchFileMessage,
  useEnqueueFileMessage,
  useFlashToast,
  useGetGroup,
  useGetUserDisplayName,
  useLanguage,
  useMessagesQueue,
  useMultipleFragmentUpload,
  useReceiveCreateConversation,
  useSystemNotificationSummary,
  useUpsertOneMessage,
} from "~/hooks"
import { useGroupCallInfo, useReceiveInfos } from "~/hooks/useZeGo"
import { LANG } from "~/i18n"
import {
  buildReceiveMessageResponse,
  buildSendMessageRequest,
  buildSendMessageWithoutBinary,
  CallRole,
  CONVERSATION_TYPE,
  MessageReadResponse,
  MessageResponse,
  NetCallMessageObj,
  NetCallStatus,
  ReceiveMessageRequest,
  SendMessageError,
} from "~/proto"
import { FriendLineStatus, IMMessage, SynchroMessage, UserAccountClose } from "~/proto/im_message"
import { ZeGoContext } from "~/Provider/ZegoProvider"
import { files } from "~/services"
import type { OnProgressFunction } from "~/services/api"
import { ReceiveUserInfo } from "~/services/java/biz-sdk/type"
import { ChatType } from "~/services/java/biz-sdk/ZeGoService"
import { fetchGroup } from "~/services/java/groups"
import { handleManualPushMessage } from "~/services/java/messages"
import { session } from "~/session"
import {
  enqueueSendMessage,
  getConversationDBById,
  getDBConversations,
  getMessageByQueueId,
  getMessagesQueueById,
  getUserById,
  messagesModule,
  popupModule,
  rawDequeueMessage,
  rawUpdateGroupLastFileQueue,
  sendBeforeTranslateMessage,
  setSendFileConfirmationModal,
  updateConversationDB,
  updateMessage,
  updateRequeueMessage,
  updateUser,
  useMessageModel,
  userModule,
} from "~/StateManager"
import { getMessageByIdDB, saveMessageOneDB } from "~/StateManager/Init/loadMessage"
import {
  cleanup,
  setCallId,
  setCallStatus,
  setCallType,
  setChatType,
  setReceiveUserInfo,
  setRole,
  setRoomCreateUser,
  setRoomId,
  setShowCallDialog,
  setShowInvitationDialog,
  setToken,
  useAppDispatch,
  useAppSelector,
} from "~/store"
import {
  EntityId,
  generateFileName,
  getOneGroupChatMemberById,
  getOneUserById,
  isNotDeleteOrRecall,
  loadVideoInfo,
  uploadMediaFile,
} from "~/utils"
import { jsonParse } from "~/utils/common"
import { setConversationLatestMessage } from "~/utils/conversations"
import { addReadMessageResult } from "~/utils/handleMessageRead"
import { getSystemLanguageMatchSync } from "~/utils/language"
import { delayLogReport, LOG_TYPE } from "~/utils/logUpload"
import { executeBatchOperations } from "~/utils/message"
import { saveFileToLocalPath, saveImageThumbnailToLocal, saveVideoThumbnailToLocal } from "~/utils/reUpload"
import { NormalMessageObject } from "~/utils/types"

import type { SendMessageFunction } from "./types"

// TODO: 文件超过 200 行，需要拆分

// 重试次数
const RETRY_COUNT = 3
// 重试间隔时间
const RETRY_INTERVAL = 3 /* 秒 */ * 1000

// 消息发送控制
type MessageControl = {
  // 尝试数
  attempt: number
  // 发送定时器句柄
  senderHandle?: number
}

// 消息队列
type MessagesQueue = Record<EntityId, MessageControl>

// 文件消息记录
type FileMessagesRecord = Record<EntityId, File>

type ToSendMessageQueue = {
  queueId: string
  translate?: string
  translateError?: boolean
}

const websocketReadyStateCode = ["Connecting", "Open", "Closing", "Closed"]

/**
 * 返回消息 handler
 *
 * @param sendMessage 发送消息
 * @returns 消息 handler
 */
export const useMessageHandler = (
  sendMessage: SendMessageFunction,
  websocketReadyState: ReadyState,
  initiatePin: () => void,
) => {
  const { t } = useTranslation()
  const [sysLanguage] = useLanguage()
  const dispatch = useAppDispatch()
  const upsertMessage = useUpsertOneMessage()
  const networkData = useAppSelector((state) => state.networkTip)

  const currentConversation = useCurrentConversation()
  const { updateGroupCallInfo } = useGroupCallInfo()

  const { setReceiveUserStatusMap } = useContext(ZeGoContext)
  const originReceiveInfos = useReceiveInfos()

  const [toSendMessageQueue, setToSendMessageQueue] = useState<ToSendMessageQueue[]>([])
  // 执行消息发送
  const dispatchMessage = useCallback(
    async (message: Message) => {
      if (message.type === "NOTIFICATION" || message.type === "NULL") {
        return
      }

      // const currentUser = getUserById(session.userId)
      const [type, targetId] = parseConversationId(message.conversationId)
      const { payload, payloadObj } = buildSendMessageRequest(message.id, type, targetId, message, message.referenceId)

      sendMessage(payload, payloadObj)
    },
    [sendMessage],
  )

  // 发送队列（在内存中，可控制发送定时器，不持久化）
  const sendQueueRef = useRef<MessagesQueue>({})
  // 发送消息队列记录（在状态管理中，只记录尝试数，持久化到数据库中）
  const sendMessagesQueue = useMessagesQueue()

  // 停止发送定时器并出列失败的发送消息，然后在状态管理中标记为失败（标记后会导致发送队列同步以删除消息发送控制）
  const dequeueSendMessageWhichFailed = useCallback(
    (
      queueId: EntityId,
      reason: number,
      isIBlockMessage?: boolean,
      targetConversationId?: string,
      message?: Message,
    ) => {
      const conversationId = parseConversationIdFromACKMessageId(queueId)
      const control = sendQueueRef.current[queueId]
      control && clearTimeout(control.senderHandle)
      // 移除消息队列
      messagesModule.dispatch(updateRequeueMessage(queueId, reason))
      messagesModule.dispatch(
        updateMessage({
          conversationId,
          id: queueId,
          properties: { ...message, messageFailed: reason, isIBlockMessage },
        }),
      )
    },
    [],
  )

  // 处理发送消息响应并出列发送消息，然后更新会话最新消息
  // const setConversationLatestMessage = useSetConversationLatestMessage()
  const dequeueSendMessageWithResponse = useCallback((response: MessageResponse) => {
    const { queueId, messageId, timestamp } = response
    const { senderHandle } = sendQueueRef.current[queueId] || {}
    senderHandle && clearTimeout(senderHandle) // clear
    setToSendMessageQueue((prevState) => prevState.filter((message) => message.queueId !== queueId))
    rawDequeueMessage({ queueId, messageId, timestamp })
  }, [])

  // 执行文件上传
  const fileRecordRef = useRef<FileMessagesRecord>({})
  const fileDispatchLock = useRef<Promise<void>>(Promise.resolve())
  const dispatchFileMessage = useDispatchFileMessage()
  const dequeueFileMessage = useDequeueFileMessage()
  const flashToast = useFlashToast()
  const { multipleFragmentUpload } = useMultipleFragmentUpload()

  const dispatchFile = useCallback(
    async (localMessage: Message, onProgress?: OnProgressFunction) => {
      const message = { ...localMessage }
      console.log("step 3")
      const file = fileRecordRef.current[message.id]

      const { CHAT_IMAGE, CHAT_VIDEO } = generateFileName()
      try {
        dispatchFileMessage?.(message)

        // handleRawUpdateGroupLastFileQueue
        messagesModule.dispatch(rawUpdateGroupLastFileQueue(message.id, message.timestamp))

        // handleUpdateMessage
        messagesModule.dispatch(
          updateMessage({
            conversationId: message.conversationId,
            id: message.id,
            properties: { ...message },
          }),
        )

        // todo here
        if (message.type === "FILE") {
          dequeueFileMessage?.(message)
          enqueueSendMessage(message)
          popupModule.dispatch(setSendFileConfirmationModal(undefined))
        }

        if (message.type === "IMAGE") {
          const res = await uploadMediaFile({
            file,
            onProgress,
          })

          if (!res) {
            let localPath = message.body.localPath

            // 如果上传失败，且为剪切板上传，缓存本地并存储本地路径
            if (!localPath) {
              localPath = await saveFileToLocalPath(file)
            }

            // 生成预览图片，并存入本地
            const thumbNailLocalPath = await saveImageThumbnailToLocal(file)

            const newMessage = {
              ...message,
              body: { ...message.body, localPath, thumbnailPath: thumbNailLocalPath },
            }
            dequeueSendMessageWhichFailed(
              newMessage.id,
              MessageSendFailedReason.NetWorkFailure,
              undefined,
              undefined,
              newMessage,
            )
            dequeueFileMessage?.(newMessage)

            return
          }

          const { path, size, thumbnailUri } = res
          message.body = { ...message.body, path, size, iImg: thumbnailUri || path }
          messagesModule.dispatch(
            updateMessage({
              conversationId: message.conversationId,
              id: message.id,
              properties: { ...message },
            }),
          )
          dequeueFileMessage?.(message)
          enqueueSendMessage(message)
        }

        if (message.type === "VIDEO") {
          const VideoInfoData = await loadVideoInfo(file)
          const messageCopy = { ...message, ...VideoInfoData }
          const bodyName = messageCopy.body?.name ? messageCopy.body.name + "/" : ""
          let res: { path: string } | undefined

          // ? 当视频文件体积超过10mb, 使用分片上传. 否则, 默认上传.
          if (file.size > 10 * 1024 * 1024) {
            res = await multipleFragmentUpload({
              file,
              message: messageCopy as unknown as FileMessageType,
            })
          } else {
            res = await files.uploadVideo(file, `${CHAT_VIDEO}/${bodyName}${file.name}`, onProgress)
          }

          if (!res) {
            // 如果上传失败，且为剪切板上传，缓存本地并存储本地路径
            let localPath = message.body.localPath

            if (!localPath) {
              localPath = await saveFileToLocalPath(file)
            }

            // 生成视频首帧图片，并存入本地
            const thumbNailLocalPath = await saveVideoThumbnailToLocal(file)
            // 重新构造消息对象
            const newMessage = {
              ...message,
              body: { ...message.body, localPath, thumbnailPath: thumbNailLocalPath },
            }
            delayLogReport(
              "消息发送失败 - 文件上传失败",
              {
                attachContent: `消息类型: ${newMessage.type}`,
                reason: "这里暂时拿不到具体失败原因",
                message: newMessage,
              },
              LOG_TYPE.LONG_CONNECT,
            )
            dequeueSendMessageWhichFailed(
              newMessage.id,
              MessageSendFailedReason.NetWorkFailure,
              undefined,
              undefined,
              newMessage,
            )
            dequeueFileMessage?.(newMessage)

            return
          }

          const { path } = res
          messageCopy.body = { ...messageCopy.body, path }
          messagesModule.dispatch(
            updateMessage({
              conversationId: messageCopy.conversationId,
              id: messageCopy.id,
              properties: { ...messageCopy },
            }),
          )
          dequeueFileMessage?.(messageCopy)
          enqueueSendMessage(messageCopy)
        }
      } catch (error: any) {
        // 视频加载失败，不支持该视频，提示不支持
        if (error?.type === "error") {
          flashToast(error.message)

          return
        }

        // 这里很多时候根本就进不来，上传文件接口catch了error没有往上抛的。
        dequeueFileMessage?.(message)
        flashToast(t("上传失败"))
      }
    },
    [t, dispatchFileMessage, dequeueFileMessage, flashToast],
  )

  // 入列发送文件消息并上传文件
  const enqueueFileMessage = useEnqueueFileMessage()
  const enqueueSendFileMessage = useCallback(
    (message: Message, file: File, onProgress?: OnProgressFunction) => {
      console.log("step 1")

      enqueueFileMessage?.(message)
      fileRecordRef.current[message.id] = file
      dispatchFile(message, onProgress)
    },
    [enqueueFileMessage, dispatchFile],
  )

  useEffect(() => {
    Object.entries(sendMessagesQueue).forEach(async ([queueId, attempt]) => {
      if (attempt !== 0) return

      try {
        const result = await sendBeforeTranslateMessage(queueId)
        setToSendMessageQueue((prevState) => [...prevState, { queueId, attempt, translate: result }])
      } catch (e) {
        setToSendMessageQueue((prevState) => [...prevState, { queueId, attempt, translateError: true }])
        console.log(e)
      }
    })
  }, [sendMessagesQueue])

  // 从状态管理同步队列记录到发送队列
  // const requeueMessage = useRequeueMessage()
  useEffect(() => {
    const currentSendQueue = sendQueueRef.current
    sendQueueRef.current = toSendMessageQueue.reduce((queue, messageQueue) => {
      // 忽略标记失败的消息（尝试数<0 表示失败）

      const { queueId, translate, translateError } = messageQueue
      const attempt = getMessagesQueueById(queueId)

      if (attempt === undefined || attempt < 0) {
        return queue
      }

      // 为新的发送信息创建定时器并加入发送队列
      if (!currentSendQueue[queueId]) {
        let message = getMessageByQueueId(queueId)

        // 发送发送消息的请求，若超过重试次数则标记失败并停止继续尝试
        const sendSendMessageRequest = () => {
          const msg = sendQueueRef.current[queueId]

          if (!msg) return

          // 是否全部消息发送失败，模拟发送失败场景
          if (++msg.attempt > RETRY_COUNT || websocketReadyState !== ReadyState.Open || window.isMessageFailure) {
            const tcp = Storage.get(OssStorage.HTTP_NETWORK)?.tcp

            // 失败原因
            const errorContent =
              websocketReadyState !== ReadyState.Open
                ? "长链接断开"
                : `重试发送 ${RETRY_COUNT} 次后，未收到 ack,开始发起 pin 检查`

            delayLogReport(
              "消息发送失败 - 长链接断开/重试发送 3 次",
              {
                attachContent: `长链接ip：${tcp}，长链接状态：${websocketReadyStateCode[websocketReadyState]}，当前网络状态：${networkData.status}，失败原因：${errorContent}`,
                messageId: queueId,
                messageControlInfo: msg,
                message: message,
              },
              LOG_TYPE.LONG_CONNECT,
            )

            // 只有在长链接连接状态时，才发起pin检查
            if (websocketReadyState === ReadyState.Open) {
              initiatePin()
            }

            // 标记失败
            dequeueSendMessageWhichFailed(queueId, MessageSendFailedReason.NetWorkFailure)

            if (message) {
              // const currentUser = getUserById(session.userId)
              const [type, targetId] = parseConversationId(message.conversationId)
              const sendMessage = buildSendMessageWithoutBinary({
                queueId: message.id,
                type,
                targetId,
                messageObject: message as NormalMessageObject,
                referenceId: message.referenceId,
                // nick: session.nickname || session.username,
                // icon: session.avatar,
                // nick: currentUser?.nickname || currentUser?.username,
                // icon: currentUser?.avatar,
              })

              // 消息失败后，补偿机制，发送消息
              return handleManualPushMessage(IMMessage.toBinary(sendMessage)).then((res) => {
                if (!res) return

                const resObj = jsonParse(res)

                // 收到 ack 标记消息成功
                if (resObj.dataType && resObj.dataType === "IMChatMessageACK") {
                  const { ackMsgId: queueId, sMsgId: messageId, sendTime } = resObj.chatMessageAck

                  handleMessageResponse({
                    queueId,
                    messageId,
                    timestamp: Number(sendTime),
                  })
                }
              })
            }
          }

          if (message) {
            // 当翻译失败时，将此消息设置为失败
            if (translateError) {
              delayLogReport("消息发送失败 - 翻译失败", `${queueId}-翻译失败,将此消息设置为失败`, LOG_TYPE.LONG_CONNECT)

              return dequeueSendMessageWhichFailed(queueId, MessageSendFailedReason.NetWorkFailure)
            } else if (translate && message && message.body) {
              const body = { ...message.body, translate }
              message = Object.assign({}, message, { body })
            }

            if (message.conversationType === CONVERSATION_TYPE.FRIEND) {
              const currentUser = getUserById(message.targetId)

              // 如果用户已注销，直接处理为失败
              if (currentUser?.disableStatus === UserDisableStatus.ACCOUNT_CANCELLATIONS) {
                return dequeueSendMessageWhichFailed(queueId, MessageSendFailedReason.AccountCancellationsFailure)
              }

              // 如果当前用户在黑名单内，直接处理为失败
              if (currentUser?.blocked) {
                return dequeueSendMessageWhichFailed(queueId, MessageSendFailedReason.BlockListFailure, true)
              }
            }

            dispatchMessage(message)
          }

          // 重新队列
          messagesModule.dispatch(updateRequeueMessage(queueId))
          msg.senderHandle = window.setTimeout(sendSendMessageRequest, RETRY_INTERVAL)
        }

        // 启动发送定时器并加入发送队列
        currentSendQueue[queueId] = { attempt: 0 }

        // 立即发送刚队列的发送消息请求
        sendSendMessageRequest()
      }

      // 更新队列中现有的尝试数
      return { ...queue, [queueId]: { ...currentSendQueue[queueId], attempt } }
    }, {})
  }, [dequeueSendMessageWhichFailed, dispatchMessage, toSendMessageQueue, websocketReadyState, networkData])

  // 接收队列（在内存中，可控制发送定时器，无需持久化）
  const receiveQueueRef = useRef<MessagesQueue>({})

  // 停止发送定时器并出列接收消息
  const dequeueReceiveMessage = useCallback((queueId: EntityId) => {
    const queue = receiveQueueRef.current

    clearTimeout(queue[queueId].senderHandle)
    delete queue[queueId]
  }, [])

  // 处理接收消息请求
  const getMessageSummary = useSystemNotificationSummary()
  // const getUser = useGetUser()
  const getUserDisplayName = useGetUserDisplayName()
  const getGroup = useGetGroup()
  const createFriendConversation = useReceiveCreateConversation()
  const createGroupConversation = useCreateGroupConversation()
  // 会话定位消息
  const locationMessage = useMessageModel("locationMessage")
  // 所有会话消息
  const conversationMessages = useMessageModel("conversationMessages")
  const handleReceiveMessageRequest = async ({ message, responseObject }: ReceiveMessageRequest) => {
    // 消息接受回执 若不发送 服务器会继续重发消息 间隔6s,5s
    const { payload, payloadObj } = buildReceiveMessageResponse(responseObject.sMsgId as string, {
      ...responseObject,
      from: session.userId,
    })
    sendMessage(payload, payloadObj)

    const conversationId = message.conversationId
    const targetId = responseObject.from
    const existingConversation = await getConversationDBById(conversationId)
    // 会话最后一条消息id
    const lastMessageId = existingConversation ? String(existingConversation.latestMessageId) : ""
    // 会话内消息是否包含该id
    const stateMessages = conversationMessages[conversationId]
    const stateMessagesId = stateMessages ? Object.keys(stateMessages) : []

    if (!existingConversation && message.targetId !== session.userId) {
      // 创建单聊
      message.conversationType === CONVERSATION_TYPE.FRIEND && (await createFriendConversation(message))

      // 创建群聊
      if (message.conversationType === CONVERSATION_TYPE.GROUP) {
        await fetchGroup(targetId)
        createGroupConversation({ conversationId, targetId, isSwitchConversation: false, messageId: message.id })
      }
    }

    // 更新消息所属对话的最新消息
    if (isNotDeleteOrRecall(message)) {
      setConversationLatestMessage(message)
    }

    // 不存在定位消息时，插入消息，存在定位消息时，只存入本地
    const shouldExecuteBatch =
      !locationMessage ||
      locationMessage.conversationId !== message.conversationId ||
      !lastMessageId ||
      stateMessagesId.includes(lastMessageId)

    if (shouldExecuteBatch) {
      // 执行批量操作
      await executeBatchOperations(message)
    } else {
      saveMessageOneDB(message)
    }

    // 触发消息系统通知
    const isEnableNotifications = Storage.get("ENABLE_NOTIFICATIONS")
    const messageConversationId = message.conversationId as string
    const group = getGroup(messageConversationId.split("-")[1])
    const groupMember = group && (await getOneGroupChatMemberById(group.id, message.fromUserId))
    // const user = group ? (groupMember as unknown as User) : getUserById(message.fromUserId)
    const user = group ? (groupMember as unknown as User) : await getOneUserById(message.fromUserId)
    const doNotDisturbed = existingConversation?.doNotDisturbed

    // if (message.type === MessageType.RECALL) {
    //   await loadConversation(1, 2, true)
    // }

    // 发送接受的消息通知，若开启声音还会有声音
    if (
      window.__ELECTRON_CONTEXT_BRIDGE__ &&
      isEnableNotifications &&
      !doNotDisturbed &&
      session.userId !== message.fromUserId &&
      (user || group)
    ) {
      const title = group?.name ?? getUserDisplayName(user) ?? ""
      const content = group
        ? `${getUserDisplayName(user) || message.nick || message.senderName}: ${getMessageSummary(message)}`
        : getMessageSummary(message)

      // 获取当前语种
      let language = Storage.get("language") ? Storage.get("language") : "en"

      if (language === LANG.system) {
        language = getSystemLanguageMatchSync(sysLanguage)
      }

      let formateContent = content

      // 非简体中文与繁体中文，显示 emoji
      if (![LANG.zhCN, LANG.zhTW].includes(language)) {
        // 过滤表情消息为 [表情]
        formateContent = content.replace(/\[[^\]]+\]/g, "[emoji]")
      }

      window.__ELECTRON_CONTEXT_BRIDGE__.notifier({ title, content: formateContent })
    }
  }

  // 处理消息响应
  const handleMessageResponse = useCallback(
    (response: MessageResponse) => {
      const { queueId } = response
      // console.log("response", { response })

      if (receiveQueueRef.current[queueId]) {
        // 在接收队列中则出列
        dequeueReceiveMessage(queueId)
      } else if (sendQueueRef.current[queueId]) {
        // 在发送队列中则出列发送消息并处理消息响应
        dequeueSendMessageWithResponse(response)
      }
    },
    [dequeueReceiveMessage, dequeueSendMessageWithResponse],
  )

  // 处理发送消息错误
  const handleSendMessageError = useCallback(
    (error: SendMessageError) => {
      const { reason, messageId, isIBlockMessage, targetId } = error

      if (reason === "NOT_FRIEND") {
        dequeueSendMessageWhichFailed(messageId, MessageSendFailedReason.NotFriendFailure)

        console.warn("TODO: 设置会话不是好友状态 - ", error)
      }

      if (reason === "IN_BLOCKLIST") {
        // 黑名单只会发生在单聊，所以可以生成固定会话id
        const conversationId = targetId && buildConversationId(CONVERSATION_TYPE.FRIEND, targetId)
        dequeueSendMessageWhichFailed(
          messageId,
          MessageSendFailedReason.BlockListFailure,
          isIBlockMessage,
          conversationId,
        )

        console.warn("TODO: 对方拒绝你的消息 - ", error)
      }

      delayLogReport(
        "消息发送失败",
        { attachContent: `消息类型: `, reason: reason, error: error },
        LOG_TYPE.LONG_CONNECT,
      )
    },
    [dequeueSendMessageWhichFailed],
  )

  // 若没有ack的消息，已读回执过多时，必须要将第一次处理和后续处理分开，否则将会产生消息丢失
  const readQueueId = useRef<string[]>([])
  // 处理消息已读回执响应
  const handleMessageRead = async (response: MessageReadResponse) => {
    const { messageId, cMsgId, readStatus } = response
    const readQueueIds = readQueueId.current

    // 若已读回执发生时，此消息的发送者还未收到 ack，则 此条消息将还会在发送队列，所以需要重置 消息id
    if (cMsgId && toSendMessageQueue.some((value) => value.queueId === cMsgId && !readQueueIds.includes(cMsgId))) {
      readQueueIds.push(cMsgId)
      readQueueId.current = readQueueIds

      // 消息置为成功
      rawDequeueMessage({ queueId: cMsgId, messageId })
      // 处理为已读
      updateMessageReadStatus(response)
    } else {
      if (cMsgId && readQueueIds.includes(cMsgId)) {
        window.setTimeout(() => {
          updateMessageReadStatus(response)
        }, 400)
      } else {
        updateMessageReadStatus(response)
      }
    }
  }

  // 更新消息未读
  async function updateMessageReadStatus(response: MessageReadResponse) {
    const { messageId, readStatus, cMsgId } = response

    const conversationIds = cMsgId && parseConversationIdFromACKMessageId(cMsgId)
    const message =
      (!!cMsgId && (await getMessageByIdDB(cMsgId, conversationIds))) ||
      (await getMessageByIdDB(messageId, conversationIds))
    // TODO: 目前只做自增，1. ack丢失的情况不会很多，2. 退出关闭会自动清空
    // readQueueId.current = readQueueIds.filter(value => value !== cMsgId)

    if (!message) return

    const { id, conversationId } = message

    messagesModule.dispatch(updateMessage({ id, conversationId, properties: { readStatus } }))
  }

  // 更新消息未读
  const handleUpdateMessageRead = useCallback(
    async ({ messageId, conversationId }: { messageId: EntityId; conversationId?: EntityId }) => {
      const message = await getMessageByIdDB(messageId, conversationId)

      if (message) {
        const { id } = message
        messagesModule.dispatch(
          updateMessage({
            conversationId,
            id,
            properties: { ...message, inComingRead: true },
          }),
        )
        addReadMessageResult(String(id))
      }

      if (conversationId) {
        updateConversationDB(conversationId, { unreadCount: 0 })
      }
    },
    [upsertMessage],
  )

  // 更新备注和描述
  const handleUpdateRemarks = (message: SynchroMessage) => {
    const { content: contentStr, sessionId } = message

    if (!contentStr.trim()) return

    try {
      const content = JSON.parse(contentStr)
      const data = { id: sessionId, remarks: content?.remark as string, description: content?.descRemark as string }

      const conversationId = buildConversationId(CONVERSATION_TYPE.FRIEND, sessionId)
      userModule.dispatch(updateUser(sessionId, data))
      updateConversationDB(conversationId, { remarks: data.remarks })
    } catch (e) {
      console.log(e)
    }
  }

  // 清除所有未读消息数
  const handleClearAllUnReadNum = async () => {
    // 获取所有未读会话列表
    const conversationList = await getDBConversations({ isAllUnread: true })
    const unReadConversationIds = conversationList.map((x) => x.id)

    // 将会话列表的未读数置为0,readTag置为0
    unReadConversationIds.forEach((id) => updateConversationDB(id, { unreadCount: 0, readTag: 0 }))
  }

  // 更新好友在线状态
  const handleUpdateonLineStatus = useCallback(({ friendId, status }: FriendLineStatus) => {
    userModule.dispatch(updateUser(friendId, { onlineStatus: status == 1 }))
  }, [])

  // 更新用户账号状态, TODO: 目前为已注销
  const handleUpdateAccountStatus = ({ userId, optCloseUserId, sMsgId: messageId }: UserAccountClose) => {
    dequeueSendMessageWhichFailed(messageId, MessageSendFailedReason.AccountCancellationsFailure)
    console.warn("TODO: 该用户已注销 - ", messageId)

    const update = {
      operatorsId: optCloseUserId,
      disableStatus: UserDisableStatus.ACCOUNT_CANCELLATIONS,
      avatar: AccountCalcellationIcon,
    }
    userModule.dispatch(updateUser(userId, { ...update }))
  }

  const updateGroupReceiveInfos = useCallback(
    (operationUsers: EntityId[], targetStatus: NetCallStatus) => {
      // 将接受通话的成员加入到成员列表中
      operationUsers.forEach((operationUser) => {
        setReceiveUserStatusMap?.((prev) => {
          return produce(prev, (draft) => {
            draft[operationUser] = targetStatus
          })
        })
      })
    },
    [setReceiveUserStatusMap],
  )

  const clearReceiveInfo = () => {
    setReceiveUserStatusMap?.((prev) =>
      produce(prev, (draft) => {
        draft = {}
      }),
    )
  }
  const handleReceiveNetCallMessage = useCallback(
    (params: NetCallMessageObj) => {
      const { status, roomCreateUser, callId, roomUsers, roomId, token, callType, chatType, operationUsers } =
        params.body
      const isSingleChat = chatType === 1

      if (!isSingleChat && currentConversation?.targetId) {
        updateGroupCallInfo(currentConversation.targetId)
      }

      switch (status) {
        case NetCallStatus.WAITING_TO_CONNECT:
        case NetCallStatus.INVITATION_JOIN:
          dispatch(setToken(token))
          dispatch(setCallId(Number(callId)))
          dispatch(setChatType(isSingleChat ? ChatType.SINGLE_CHAT : ChatType.GROUP_CHAT))
          dispatch(setToken(token))
          dispatch(setRoomId(roomId))
          dispatch(setCallType(callType))
          dispatch(setRoomCreateUser(roomCreateUser))
          dispatch(setCallStatus(status))

          if (operationUsers.includes(session.userId) || isSingleChat) {
            dispatch(setShowInvitationDialog(true))
          } else {
            updateGroupReceiveInfos(operationUsers, NetCallStatus.WAITING_TO_CONNECT)
          }

          break
        case NetCallStatus.CANCELED:
          dispatch(setShowCallDialog(false))
          dispatch(setShowInvitationDialog(false))
          dispatch(cleanup())
          clearReceiveInfo()
          break
        // 拒绝
        case NetCallStatus.REJECT:
          if (isSingleChat) {
            dispatch(setShowCallDialog(false))
            dispatch(setShowInvitationDialog(false))
            dispatch(cleanup())
            clearReceiveInfo()
          } else {
            updateGroupReceiveInfos(operationUsers, NetCallStatus.REJECT)
          }

          break
        //  接听
        case NetCallStatus.ACCEPT:
          dispatch(setCallId(Number(callId)))
          dispatch(setChatType(isSingleChat ? ChatType.SINGLE_CHAT : ChatType.GROUP_CHAT))
          dispatch(setToken(token))
          dispatch(setRoomId(roomId))
          dispatch(setCallType(callType))
          dispatch(setRoomCreateUser(roomCreateUser))
          dispatch(setRole(CallRole.target))
          dispatch(setCallStatus(status))

          if (isSingleChat) {
            dispatch(setShowInvitationDialog(false))
            dispatch(setShowCallDialog(true))
          } else {
            const joinedUsers = operationUsers
              .map((item) => {
                const user = getUserById(item)

                return user
                  ? {
                      avatar: user.avatar,
                      nickname: getUserDisplayName(user),
                      userUid: user.id,
                    }
                  : false
              })
              .filter(Boolean) as ReceiveUserInfo[]
            const tempReceiveUserInfos = cloneDeep(originReceiveInfos) || []
            dispatch(setReceiveUserInfo([...tempReceiveUserInfos, ...joinedUsers]))
            updateGroupReceiveInfos(operationUsers, NetCallStatus.ACCEPT)
          }

          break
        // 挂断
        case NetCallStatus.HANGUP:
          if (isSingleChat || roomUsers.length < 2) {
            dispatch(setShowCallDialog(false))
            dispatch(setShowInvitationDialog(false))
            dispatch(cleanup())
            clearReceiveInfo()
          } else {
            updateGroupReceiveInfos(operationUsers, NetCallStatus.HANGUP)
          }

          break

        // 结束
        case NetCallStatus.END:
          {
            const quit = () => {
              dispatch(setShowCallDialog(false))
              dispatch(setShowInvitationDialog(false))
              dispatch(cleanup())
              clearReceiveInfo()
            }

            if (isSingleChat) {
              quit()
            } else {
              updateGroupReceiveInfos(operationUsers, NetCallStatus.END)

              if (roomUsers.length < 2) {
                quit()
              }
            }
          }

          break
        // 主动加入
        case NetCallStatus.PROACTIVE_JOINING:
          {
            const joinedUsers = operationUsers
              .map((item) => {
                const user = getUserById(item)

                return user
                  ? {
                      avatar: user.avatar,
                      nickname: getUserDisplayName(user),
                      userUid: user.id,
                    }
                  : false
              })
              .filter(Boolean) as ReceiveUserInfo[]
            const tempReceiveUserInfos = cloneDeep(originReceiveInfos) || []
            dispatch(setReceiveUserInfo([...tempReceiveUserInfos, ...joinedUsers]))
            updateGroupReceiveInfos([...operationUsers, roomCreateUser], NetCallStatus.ACCEPT)
          }
          break
        // 已经在其他设备接听
        case NetCallStatus.OTHER_DEVICES:
          dispatch(setShowInvitationDialog(false))
          dispatch(cleanup())
          clearReceiveInfo()
          break
      }
    },
    [
      currentConversation?.targetId,
      updateGroupCallInfo,
      dispatch,
      clearReceiveInfo,
      updateGroupReceiveInfos,
      originReceiveInfos,
      getUserDisplayName,
    ],
  )

  return {
    enqueueSendFileMessage,
    handleReceiveMessageRequest,
    handleMessageResponse,
    handleSendMessageError,
    handleMessageRead,
    handleUpdateMessageRead,
    handleUpdateRemarks,
    handleClearAllUnReadNum,
    handleUpdateonLineStatus,
    handleUpdateAccountStatus,
    handleReceiveNetCallMessage,
  }
}
