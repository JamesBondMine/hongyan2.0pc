import { t } from "i18next"
import Storage from "store"

import { IPhoneUserAgent, OssStorage } from "~/constant"
import { emojiToIcon, emojis } from "~/data"
import { AtMessageRecordTypeItem, Message } from "~/entities"
import { TextMessageObject } from "~/proto"
import { IMChatMessage } from "~/proto/im_message"
import { session } from "~/session"
import { clearMessageConversation, messagesModule, updateConversationDB } from "~/StateManager"

import { isElectronEnvironment } from "./electron"
import type { EntityId } from "./entity"

/**
 * 使用转义字符括住用户 ID 以便转义成对应的昵称
 *
 * @param userId 用户 ID
 * @returns 转义字符括住的用户 ID 片段
 */
export const wrapMessageContentUserId = (userId: EntityId) => `\v${userId}\v`

export type RenderTextMessageContentParams = {
  // 消息内容
  content: string
  // At 用户记录
  atRecord: Record<string, string>
  // 是否显示 "我自己"
  showMyself?: boolean
  // At 消息映射函数
  atMapper?: (userId: EntityId, nickname: string, index: number) => React.ReactNode
  // 纯文本消息映射函数
  plainMapper?: (plain: string, index: number) => React.ReactNode
}

/**
 * 把表情标记转换为emoji表情
 * @param content
 * @returns
 */
export const replaceEmojiMark = (content: string): string => {
  return content?.replace(/\[{1,2}(.*?)\]{1,2}/gi, (match, p1) => {
    return emojis.indexOf(match) !== -1
      ? `<img height="20" style="vertical-align: middle;" src="${emojiToIcon(match)}" alt="[${p1}]" />`
      : match
  })
}

/**
 * 获取at类型的消息的消息体全部内容，即：
 * 将 这样的格式
 * "\u000b1726421293536579586\u000b @12 @144 \u000b1726421293536579586\u000b 88888"
 *
 * 结合消息体里的atInfo判断，
 * 转换为
 *
 *
 * @11 @12 @144 @11 88888
 * @param message 消息体对象
 * @returns
 */

export const getMessageFullContentOfAtTypeMessage = (textMessage: TextMessageObject): string => {
  // console.log("textMessage--:", textMessage)

  const msgArrSplitedByAtCode: string[] = textMessage.body.content.split("\u000b")

  /**
   * 在1.4.5版本中发现一个bug，下一个迭代可能解决：
   1 同时艾特了多个人 接口返回的消息体中的a艾特信息中被艾特的人的用户id , atInfo字段只有第一个被艾特的人没有第一个之后的


   * 2 发的消息是没那么多中间空格的：
   * @11 @12 @13 1111111 222222222 333333333 5555555555555555@11 6666666
   * 接口返回的转换为了：
   *
   * "\u000b1726421293536579586\u000b @12 @13 1111111 222222222 333333333            5555555555555555\u000b1726421293536579586\u000b 6666666"
   */

  //因为有上述bug的存在，所以使用了这个通用的方案，不管接口有没有bug，都可以正确拼接出最终的文本
  const result = msgArrSplitedByAtCode
    .map((s: string) => {
      const atInfo = textMessage.body.atInfo as AtMessageRecordTypeItem[]

      const obj = atInfo.find((ss: AtMessageRecordTypeItem) => ss.uId === s)

      if (obj) {
        return "@" + obj.uNick
      } else {
        return s
      }
    })
    .join("")

  // console.log("result-:", result)

  return result
}

/**
 * 添加网址样式
 *
 * @param text 渲染文本消息内容参数
 * @returns 带有样式的链接
 */
export function addLinkStyle(content: string) {
  if (!content) {
    return ""
  }

  const urlPattern =
    /(?:(https?|ftps?|sftp|smtp|imap|pop3|ldaps?|telnet|ssh|git|rsync|wss?):\/\/)?((([a-zA-Z0-9-]+\.)+[a-zA-Z]{2,}|localhost)|((\d{1,3}\.){3}\d{1,3})|(\[[0-9a-fA-F:]+\]))(:\d+)?(\/[\S]*)?/
  content = content.replace(urlPattern, function (match) {
    // 因为在发送时进行了&转义，这里进行url匹配时会有问题，所以这里需要反转回来
    let href = match.replace(/&amp;/g, "&")

    if (match.indexOf("http") == -1) {
      href = "http://" + match
    }

    return `<span style="color: #ADD8E6; cursor: pointer;" onclick="window.open('${href}', '_blank')" onmouseover="this.style.textDecoration='underline' "onmouseout="this.style.textDecoration='none'">${match}</span>`
  })
  //文本换行
  const contentWithLineBreak = content.replace(/\n/g, "<br>")

  return contentWithLineBreak
}

/**
 * 渲染文本消息内容
 *
 * @param RenderTextMessageContentParams 渲染文本消息内容参数
 * @returns 映射后的节点数组（默认为字符串）
 */
export const renderTextMessageContent = ({
  content,
  atRecord,
  showMyself = true,
  atMapper = (_never, nickname) => `@${nickname}`,
  plainMapper = (plain) => plain,
}: RenderTextMessageContentParams): React.ReactNode[] => {
  // AtMessageObject 在 TextMessageObject 之上加了 atRecord 字段，@某人的片段在信息中表示为以控制字符 "\v" 括住的用户 EntityID（这里使用正则表达式匹配）
  // 具体决策参考 https://confluence.dev.t1t.com.cn/pages/viewpage.action?pageId=8945859
  if (!content) {
    return []
  }

  return content.split(/(\v-?\d+\v)/).map((fragment, index) => {
    const matchResult = fragment.match(/^\v(-?\d+)\v$/)

    if (!matchResult) {
      return plainMapper(fragment, index)
    }

    const matchUserId = matchResult[1]
    const nickname: string =
      showMyself && matchUserId === session.userId
        ? t("我自己")
        : (atRecord || {})[matchUserId] ?? t("未知用户", { userId: matchUserId })

    return atMapper(matchUserId, nickname, index)
  })
}

export enum MessageType {
  TEXT = "TEXT",
  IMAGE = "IMAGE",
  VIDEO = "VIDEO",
  FILE = "FILE",
  RECALL = "RECALL",
  AT = "AT",
  DELETE = "DELETE",
  NULL = "NULL",
  NOTIFICATION = "NOTIFICATION",
}

/**
 * 判断消息是否为特殊消息，包括 RECALL、DELETE、NULL 和 NOTIFICATION 类型。
 * @param {Message} message - 要判断的消息。

 * @returns {boolean} 如果消息是特殊消息，则返回 true；否则返回 false。
 */
export const isSpecialMessage = (message: Message): message is Message & { type: MessageType } =>
  [MessageType.RECALL, MessageType.DELETE, MessageType.NULL, MessageType.NOTIFICATION].includes(
    message.type as MessageType,
  )

/**

 * 判断消息类型是否不为 DELETE、NULL 或 RECALL。
 * @param {Message} message - 待判断的消息对象。

 * @returns {boolean} 如果消息类型不是 DELETE、NULL 或 RECALL，则返回 true；否则返回 false。
 */
export const isNotDeleteOrRecall = (message: Message): boolean => {
  return message.type !== MessageType.DELETE && message.type !== MessageType.RECALL && message.type !== MessageType.NULL
}

/**
 * 打开会话记录子窗口
 * @param url 窗口地址
 * @param uniqueId 窗口唯一标识
 * @param messageList 会话列表
 * @param isChild 当前是否是子窗口
 */
export const createChildWindows = ({
  currentUserId,
  url,
  uniqueId,
  modalTitle,
  title,
  messageList,
  deepLength,
  msgId,
  isChild = false,
}: {
  currentUserId: string
  url: string
  uniqueId: string
  modalTitle: string
  title: string
  messageList: IMChatMessage[]
  deepLength: number
  msgId: string
  isChild?: boolean
}) => {
  if (isElectronEnvironment) {
    const config = Storage.get(OssStorage.HTTP_NETWORK)
    const childWinOptions = {
      uniqueId,
      msgId,
      currentUserId,
      url,
      width: 420,
      height: 460,
      userAgent: IPhoneUserAgent,
      modalTitle,
      title,
      messageList,
      deepLength,
      config,
    }

    if (!isChild) {
      window.__ELECTRON_CONTEXT_BRIDGE__ && window.__ELECTRON_CONTEXT_BRIDGE__.createChildWindows(childWinOptions)
    } else {
      window.__ELECTRON_CONTEXT_BRIDGE_CHILD__ &&
        window.__ELECTRON_CONTEXT_BRIDGE_CHILD__.createChildWindows(childWinOptions)
    }
  }
}

// 处理特殊字符
export const escapeRegExp = (str: string) => {
  // 转义正则表达式中的特殊字符，防止正则冲突
  return str.replace(/[-/\\^$*+?.()|[\]{}]/g, "\\$&")
}

// 搜索高亮展示
export const formatHighlightSearchKeyword = ({
  content,
  searchText,
  color = "#4791ff",
}: {
  content: string
  searchText?: string
  color?: string
}) => {
  if (!searchText) return content

  // 如果 searchText 中包含特殊字符，需要进行正则表达式的转义处理。
  const escapedSearchText = escapeRegExp(searchText)
  // 高亮时，不高亮标签内容
  const splitParts = content.split(/(<[^>]+>)/)

  // 使用replace()方法将匹配到的关键字替换为带有高亮样式的文本
  return splitParts
    .map((splitPart) => {
      if (splitPart.match(/<[^>]+>/)) return splitPart

      return splitPart.replaceAll(escapedSearchText, (matched) => `<span style="color: ${color}">${matched}</span>`)
    })
    .join("")

  // 使用 replaceAll 进行全局替换
  // return content.replaceAll(escapedSearchText, `<span style="color: ${color}">${escapedSearchText}</span>`)

  // 创建正则表达式对象，不区分大小写
  // const regex = new RegExp(escapedSearchText, "gi")

  // 使用replace()方法将匹配到的关键字替换为带有高亮样式的文本
  // return content.replace(regex, (matched) => `<span style="color: ${color}">${matched}</span>`)
}

// 消息格式化，加入搜索关键词
export function formatMessageSearchKeyword(message: Message) {
  let searchKeyword = ""

  switch (message.type) {
    case "FILE":
      searchKeyword = message.body.name
      break
    case "AT":
      searchKeyword = renderTextMessageContent({
        content: message.body.translate || message.body.content,
        atRecord: message.body.atRecord,
        plainMapper: replaceEmojiMark,
      }).join("")
      break
    case "TEXT":
      searchKeyword = message.body.translate || message.body.content
      break
  }

  return {
    ...message,
    searchKeyword,
  }
}

// 消息格式化，加入搜索关键词
export function formatMessageListSearchKeyword(messages: Message[]) {
  return messages.map((message) => formatMessageSearchKeyword(message))
}

// 模糊搜索消息列表
export async function getMessagesByKeyword(searchVal: string): Promise<Message[] | undefined> {
  if (!window.__ELECTRON_CONTEXT_DB_BRIDGE__) return

  const res = await window.__ELECTRON_CONTEXT_DB_BRIDGE__.getMessagesByKeyword(searchVal)

  return res
}

// 模糊搜索消息列表参数类型
export type SearchMessagesParamsType = {
  pageNum: number
  pageSize: number
  where: Record<string, any>
  order?: [string, "ASC" | "DESC"][]
  includes?: Record<string, string[]>
  excludes?: Record<string, string[]>
  // 返回数据包含的字段名
  attributes?: string[]
  searchValue: string
  // 需要搜索字段名
  searchKeys?: string[]
}

// 模糊搜索消息分页列表
export async function getMessagesByKeywordWithPage(
  searchParams: SearchMessagesParamsType,
): Promise<Message[] | undefined> {
  if (!window.__ELECTRON_CONTEXT_DB_BRIDGE__) return

  const defaultParams = { order: [["timestamp", "DESC"]], searchKeys: ["searchKeyword"] }
  const params = { ...defaultParams, ...searchParams }

  const res = await window.__ELECTRON_CONTEXT_DB_BRIDGE__.queryMessagesByKeywordWithPage(params)

  return res
}

// 清除某个时间点之前的所有消息
export function clearConversationMessagesBeforeTime({
  conversationId,
  timestamp,
}: {
  conversationId: string
  timestamp?: number
}) {
  messagesModule.dispatch(clearMessageConversation({ conversationId, timestamp }))
}
