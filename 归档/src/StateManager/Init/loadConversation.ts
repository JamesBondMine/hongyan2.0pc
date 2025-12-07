import { isNil, uniqWith } from "lodash"

import { DEFAULT_FRIEND_ID, DEFAULT_PAGESIZE } from "~/constant"
import { AtMessageRecordTypeItem, buildConversationId, Conversation, Message } from "~/entities"
import { CONVERSATION_TYPE, TYPE_MESSAGE_MAPPING } from "~/proto"
import { DialogItem, MessageDialogHistory, PaymentNoticeDialogHistory } from "~/services/java/biz-sdk/DialogServie"
import { batchSetDialogReadTag, fetchConversations } from "~/services/java/dialogs"
import {
  conversationModule,
  getConversationListUpdateTime,
  getConversations,
  getConversationUnread,
  groupModule,
  setConversationDBsListSyncTime,
  setConversations,
  setConversationsUpdateTime,
  setGroupNotificationsUnReadCount,
} from "~/StateManager"
import { saveMessagesDB } from "~/StateManager/Init/loadMessage"
import { generateMessageBody } from "~/thunks"
import { generatePaymentNoticeMessage } from "~/utils"
import { getAllConversationRead } from "~/utils/conversationRead"
import { deleteDBQueueTask, getAllQueueTask, TaskTypeEnum } from "~/utils/queueTask"

/**
 * 处理一个项目并生成一个会话对象。
 *
 * @param {object} item - 要处理的项目。
 * @returns {Promise<Conversation|null>} 一个 Promise，解析为 Conversation 或 null。
 */
async function processItem(
  item: DialogItem,
  conversationReadListObj: Record<string, number>,
): Promise<{ conversation: Conversation; lastMessage: Message | null } | null> {
  const type: CONVERSATION_TYPE = item.dialogType === 1 ? CONVERSATION_TYPE.GROUP : CONVERSATION_TYPE.FRIEND

  // 过滤 群助手 系统公告
  if ([DEFAULT_FRIEND_ID.GROUP_ASSISTANT, DEFAULT_FRIEND_ID.SYSTEM_ANOUNCEMENT].includes(item.peerUid)) {
    return null
  }

  const messageDialogHistory = item.messageDialogHistory
  const conversationId = buildConversationId(type, item.peerUid)

  let latestMessageId = undefined
  let lastMessage = null

  if (messageDialogHistory) {
    switch (item.peerUid) {
      // 支付通知消息
      case DEFAULT_FRIEND_ID.PAYMENT_NOTICE: {
        const msgHistory = messageDialogHistory as PaymentNoticeDialogHistory
        latestMessageId = msgHistory.smsgId || msgHistory.id
        lastMessage = generatePaymentNoticeMessage(msgHistory)
        break
      }
      default: {
        const msgHistory = messageDialogHistory as MessageDialogHistory
        let messageBody = generateMessageBody(messageDialogHistory as any)
        const atInfo = messageBody.atInfo as AtMessageRecordTypeItem[]

        if (messageBody.atInfo) {
          const tempMap: { [key: string]: string } = {}
          atInfo.forEach(({ uId, uNick }) => {
            tempMap[uId] = uNick
          })
          messageBody = {
            ...messageBody,
            atRecord: tempMap,
          }
        }

        latestMessageId = msgHistory.msgId || msgHistory.id
        lastMessage = {
          targetId: item.peerUid,
          type: TYPE_MESSAGE_MAPPING[msgHistory.mtype],
          recallStatus: msgHistory.status,
          id: latestMessageId,
          ackMsgId: msgHistory.smsgId,
          conversationId,
          fromUserId: msgHistory.fromUid,
          body: messageBody,
          referenceId: msgHistory.referenceMsgId,
          timestamp: item.dialogTime,
          conversationType: type,
          senderName: messageDialogHistory.nick,
        }
        break
      }
    }
  }

  let unreadCount = item.unReadCount
  const clearUnReadTime = conversationReadListObj[conversationId]

  // 以本地记录的 clearUnReadTime 时间为准，与服务端会话最后一条消息时间比较，如果靠后，则以服务端为主，否则以本地为准。
  if (clearUnReadTime && messageDialogHistory && clearUnReadTime >= messageDialogHistory.sendTime) {
    unreadCount = 0
  }

  const conversation = {
    id: conversationId,
    type,
    dialogType: item.dialogType,
    targetId: item.peerUid,
    remarks: item.remarks,
    name: item.userName,
    avatar: item.avatar,
    latestMessageId: latestMessageId,
    latestMessageTimestamp: item.dialogTime,
    pinnedTime: item.pinnedTime,
    unreadCount,
    doNotDisturbed: Boolean(item.dnd),
    readTag: item.readTag,
  }

  return {
    conversation,
    lastMessage,
  }
}

/**
 * 从 API 中加载会话并更新会话模块。
 * singleLoading 只加载一次
 */
export async function loadConversation(
  currentPage = 1,
  pageSize?: number,
  singleLoading?: boolean,
  lastSyncTime?: number,
): Promise<string> {
  try {
    const currentPageSize = pageSize ?? DEFAULT_PAGESIZE
    const conversationReadList = await getAllConversationRead({ pageNumber: 1 })
    // 数组转对象
    const conversationReadListObj = conversationReadList.reduce((resObj, item) => {
      resObj[item.id] = item.clearUnReadTime

      return resObj
    }, {} as Record<string, number>)

    const res = await fetchConversations(currentPage, currentPageSize, 0, lastSyncTime)

    const { data: result, clientTime } = res
    const conversations: Conversation[] = [],
      deletedConversations: Conversation[] = [],
      allLastMessages: Message[] = []

    let groupNotificationsUnReadMessage = { unReadCount: 0, messageId: "" }

    if (result.items.length > 0) {
      // 会话数据格式化
      for (const item of result.items) {
        // 群助手，将未读数记录下来
        if (item.peerUid === DEFAULT_FRIEND_ID.GROUP_ASSISTANT) {
          groupNotificationsUnReadMessage = {
            unReadCount: item.unReadCount,
            messageId: item.messageDialogHistory?.smsgId || "",
          }
          // 设置群邀请通知未读数
          groupModule.dispatch(setGroupNotificationsUnReadCount(groupNotificationsUnReadMessage))
        }

        const tempConversationItem = await processItem(item, conversationReadListObj)

        if (tempConversationItem) {
          const { conversation, lastMessage } = tempConversationItem

          if (item.delFlag === 0) {
            conversations.push(conversation)

            if (lastMessage) {
              allLastMessages.push(lastMessage)
            }
          } else {
            deletedConversations.push(conversation)
          }
        }
      }
    }

    if (deletedConversations.length) {
      deleteConversations(deletedConversations.map((value) => String(value.id)))
    }

    // 非增量更新时，首屏数据直接使用后端返回
    if (!lastSyncTime && currentPage === 1) {
      setConversationsMany(conversations)
    }

    await saveConversation(conversations)

    await saveMessagesDB(allLastMessages)

    getConversationUnread()

    if (
      !singleLoading &&
      result.items.length &&
      (currentPage - 1) * currentPageSize + result.items.length < result.totalCount
    ) {
      return await loadConversation(result.currentPage + 1, currentPageSize, undefined, lastSyncTime)
    }

    return clientTime.toString()
  } catch (e) {
    console.error("加载会话列表异常", e)
    throw new Error("加载会话列表异常")
  }
}

// 只在长链接链接的时候，开始获取会话列表，第一次全量更新，后面按时间增量更新,从其他地方切换到会话列表时也进行更新，防止第0此接口失败，后续无法刷新会话列表
export async function initLoadConversation() {
  try {
    // 获取本地未完成同步未读数队列任务
    const allConversationQueueTask = await getAllQueueTask({ taskType: 1 })

    // 如果有未执行任务，先进行执行
    if (!window.isIgnoreBatchQueueTask && allConversationQueueTask && allConversationQueueTask.length > 0) {
      const readTagList = allConversationQueueTask.map((taskItem) => taskItem.taskParams)
      // 排除 latestSMsgId 不存在的数据
      const filterReadTagList = readTagList.filter(
        (item) =>
          !isNil(item.latestSMsgId) &&
          item.latestSMsgId !== "undefined" &&
          item.latestSMsgId !== "null" &&
          item.latestSMsgId !== "",
      )
      // 过滤重复数据
      const uniqueReadTagList = uniqWith(
        filterReadTagList,
        (a, b) => a.dialogType === b.dialogType && a.peerUid === b.peerUid && a.latestSMsgId === b.latestSMsgId,
      )
      // 批量执行已读
      await batchSetDialogReadTag(uniqueReadTagList)
      // 执行完毕，清空本地队列
      await deleteDBQueueTask({ taskType: TaskTypeEnum.ConversationReadTag })
    }

    const conversationListUpdateTime = await getConversationListUpdateTime()
    const lastSyncTime = conversationListUpdateTime ? Number(conversationListUpdateTime) : undefined

    // 发布自定义事件以通知其他部分有新消息
    const clientTime = await loadConversation(undefined, undefined, undefined, lastSyncTime)

    // 数据更新完毕，记录时间
    if (clientTime) {
      await setConversationDBsListSyncTime(clientTime)
    }
  } catch (e) {
    console.log("获取会很列表异常", e)
  }
}

// 会话数据存储
export async function saveConversation(conversations: Conversation[]) {
  if (!conversations.length) return undefined

  try {
    if (window.__ELECTRON_CONTEXT_DB_BRIDGE__) {
      await window.__ELECTRON_CONTEXT_DB_BRIDGE__.updateConversationsMany(conversations)
    }

    // 记录会话列表全亮更新后的时间，后面更新将使用增量更新
    const currentTime = new Date().getTime()
    conversationModule.dispatch(setConversationsUpdateTime(currentTime))
  } catch (e) {
    console.error("保存会话异常", e)
    throw new Error("保存会话异常")
  }
}

// 删除存储中的会话
export async function deleteConversations(ids: string[]) {
  if (!ids.length) return undefined

  try {
    if (window.__ELECTRON_CONTEXT_DB_BRIDGE__) {
      await window.__ELECTRON_CONTEXT_DB_BRIDGE__.deleteConversationsMany(ids)
    }

    // 记录会话列表全亮更新后的时间，后面更新将使用增量更新
    const currentTime = new Date().getTime()
    conversationModule.dispatch(setConversationsUpdateTime(currentTime))
  } catch (e) {
    console.error("删除会话异常", e)
    throw new Error("删除会话异常")
  }
}

export type ConversationListPragma = {
  searchType?: string[] // 会话类型 "FRIEND", "GROUP"
  size?: number // 获取数量，不传获取全部，若或取全部考虑好性能，会话列表理论无上限
  time?: number // 按照会话 latestMessageTimestamp，时间向后获取
  isTop?: boolean // 获取全部置顶会话
  isAllUnread?: boolean // 获取全部未读会话
  ids?: string[] | string
}

export async function getDBConversations(params: ConversationListPragma): Promise<Conversation[]> {
  try {
    if (window.__ELECTRON_CONTEXT_DB_BRIDGE__) {
      const result = await window.__ELECTRON_CONTEXT_DB_BRIDGE__.getConversations(params)

      if (result && result.length) return result
    }

    return []
  } catch (e) {
    console.error("获取会话列表更新时间异常", e)

    return []
  }
}

export async function getConversationsCount(): Promise<number> {
  try {
    if (window.__ELECTRON_CONTEXT_DB_BRIDGE__) {
      const result = await window.__ELECTRON_CONTEXT_DB_BRIDGE__.getConversationsCount()

      return result
    }

    return 0
  } catch (e) {
    console.error("获取会话 未读总数异常", e)

    return 0
  }
}

// 获取最近会话列表
export async function getRecentConversationList(searchType: CONVERSATION_TYPE[]): Promise<Conversation[]> {
  try {
    if (window.__ELECTRON_CONTEXT_DB_BRIDGE__) {
      const result = await window.__ELECTRON_CONTEXT_DB_BRIDGE__.getConversationsByType({
        searchType,
        size: 50,
      })

      if (result && result.length) return result
    }

    return []
  } catch (e) {
    console.error("获取会话列表异常", e)

    return []
  }
}

// 当前状态管理所有会话, 若小于50条会话时，将数据插入到会话列表中，目的，会话列表，因为时异步获取，所以每次加载时，初始化都为空，没有从状态管理中同步获取时间快
export function setConversationsMany(conversations: Conversation[], isFirstLoad?: boolean) {
  if (!conversations.length) return

  const currentConversations = getConversations()

  if (currentConversations.length < 50 || isFirstLoad) {
    conversationModule.dispatch(setConversations(conversations.slice(0, currentConversations.length || 50)))
  }
}
