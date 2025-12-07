import { EntityId } from "@reduxjs/toolkit"

import { Message } from "~/entities"
import { buildSendReadMessageWithoutBinary, CONVERSATION_TYPE } from "~/proto"
import { session } from "~/session"
import { SendMessageFunction } from "~/websocket/hooks"

const SEND_INTERVAL = 2 * 1000

type ReadStatus = "batch" | "single"

class HandleMessageRead {
  private toBeProcessedMessages?: Record<EntityId, Message>
  private processingMessages?: Record<EntityId, Message>
  private readStatus: ReadStatus
  private timer?: number
  private mountSendMessage?: SendMessageFunction

  constructor() {
    this.readStatus = "batch"
    this.init()
  }

  // 初始化
  init() {
    this.toBeProcessedMessages = undefined
    this.processingMessages = undefined
    this.readStatus = "batch"
    this.timer = undefined
    this.mountSendMessage = undefined
  }

  addReadMessage(message: Message, isSend?: boolean) {
    if (this.processingMessages && Object.keys(this.processingMessages).length && this.processingMessages[message.id]) {
      // console.log("????x1--添加readMessage被拦截", this.processingMessages)

      return
    }

    // 发送立即已读消息，先清空之前的已读消息队列，避免出现不同会话的消息发送，导致消息已读失败
    if (isSend) {
      this.sendReadMessage()
    }

    const isBatch = !isSend && this.readStatus === "batch"

    // console.log("????x1--加入", `去${isBatch ? "收集" : "直接发送"}`, message)

    if (isBatch) {
      if (!this.toBeProcessedMessages || !this.timer) {
        clearTimeout(this.timer)
        // console.log("????x1--开始计时")
        this.timer = window.setTimeout(() => {
          this.sendReadMessage()
        }, SEND_INTERVAL)
      }

      this.toBeProcessedMessages = Object.assign(this.toBeProcessedMessages || {}, { [message.id]: message })

      // console.log("????x1--加入", this.toBeProcessedMessages)
    } else {
      // 直接发送，将收集的历史也会立即执行发送
      this.sendReadMessage(message)
    }
  }

  private stateSendReadMessages(messages: Message[]) {
    if (!this.mountSendMessage) return

    if (!messages.length) return

    const sendMessageParams = {
      from: session.userId,
      to: messages[0].conversationType === CONVERSATION_TYPE.GROUP ? (messages[0].targetId as string) : "",
      type: messages[0].conversationType!,
      body: {
        sMsgId: messages.map((value) => `${value.ackMsgId}_${value.fromUserId}_${value.id}`),
        ext: "",
      },
    }
    const { payload, payloadObj } = buildSendReadMessageWithoutBinary(sendMessageParams)

    if (window.isIgnoreClearUnRead) {
      console.log("????发送已读", payloadObj)

      return
    }

    this.mountSendMessage(payload, payloadObj)
  }

  sendReadMessage(message?: Message) {
    clearTimeout(this.timer)

    const toBeProcessedMessages = this.toBeProcessedMessages || {}
    const newMessage = message ? { [message.id]: message } : {}
    const messages = Object.values(toBeProcessedMessages)

    this.processingMessages = Object.assign(this.processingMessages || {}, this.toBeProcessedMessages, newMessage)
    this.toBeProcessedMessages = undefined
    this.stateSendReadMessages(message ? [...messages, message] : messages)
  }

  handleSendResultReadMessage(id: string) {
    // console.log("????x1--我开始处理了", id, this.processingMessages)

    if (this.processingMessages) {
      delete this.processingMessages[id]
    }
  }

  setReadStatus(status: ReadStatus) {
    this.readStatus = status
  }

  // 挂载 长链接函数
  mountWebSocketSendMessage(sendMessage: SendMessageFunction) {
    this.mountSendMessage = sendMessage
  }
}

const messageReadHandler = new HandleMessageRead()

export function addReadMessage(message: Message, isSend?: boolean) {
  messageReadHandler.addReadMessage(message, isSend)
}

// 切换会话是，将记录的消息全发出去, 消息不分会话，所以暂时不需要立即发送
export function handleMessagesRead() {
  messageReadHandler.sendReadMessage()
}

export function setReadStatus(status: ReadStatus) {
  messageReadHandler.setReadStatus(status)
}

export function mountWebSocketSendMessage(sendMessage: SendMessageFunction) {
  messageReadHandler.mountWebSocketSendMessage(sendMessage)
}

// 服务端返回的消息时一条一条处理的，
export function addReadMessageResult(messageId: string) {
  messageReadHandler.handleSendResultReadMessage(messageId)
}

export function clearMessageReadData() {
  messageReadHandler.init()
}
