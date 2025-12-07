import { Message } from "~/entities"
import { CONVERSATION_TYPE } from "~/proto"
import { session } from "~/session"
import { formatHighlightSearchKeyword, renderTextMessageContent, replaceEmojiMark } from "~/utils"
import { htmlEscape } from "~/utils/common"

// 聊天记录消息展示
export const chatRecordContentNode = (message?: Message, globalKeyWord?: string) => {
  if (!message) return ""

  let contentNode = ""
  switch (message.type) {
    case "TEXT":
      contentNode = message.body.translate || message.body.content
      break
    case "AT":
      contentNode = renderTextMessageContent({
        content: message.body.translate || message.body.content,
        atRecord: message.body.atRecord,
        plainMapper: replaceEmojiMark,
      }).join("")
      break
    case "FILE":
      contentNode = message.body.name
      break
  }

  // 消息内容替换高亮
  const highLightContent = formatHighlightSearchKeyword({
    content: contentNode,
    searchText: globalKeyWord,
  })

  // 群聊以及非当前用户发送时，显示发送者
  if (message.conversationType === CONVERSATION_TYPE.GROUP && message.fromUserId !== session.userId) {
    let nickname = message.nick || message.senderName

    if (nickname) {
      nickname = htmlEscape(nickname)
    }

    return `${nickname}: ${highLightContent}`
  }

  return highLightContent
}
