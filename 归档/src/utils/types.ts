import React from "react"

import { FileUploadType } from "~/App/View/GroupSendingAssistant/FileUpload"
import type { Conversation, Message } from "~/entities"
import {
  FileMessageObject,
  ImageMessageObject,
  MessageObject,
  NotificationMessageObject,
  NullMessageObject,
  TextMessageObject,
  VideoMessageObject,
} from "~/proto"
import { IMChatMessage_MessageType } from "~/proto/im_message"
import { Grid } from "~/system"

export type DeleteConversationParams = Pick<Conversation, "targetId" | "type">

export type OnContextMenuType = React.ComponentProps<typeof Grid>["onContextMenu"]

export type PaginationType = {
  pageNumber: number
  pageSize: number
  pageStart?: number
}

export type LatestGroupSendingMessageType = {
  timestamp: number
  body: Partial<
    TextMessageObject["body"] & ImageMessageObject["body"] & VideoMessageObject["body"] & FileMessageObject["body"]
  > & { length?: number; cWidth?: number; cHeight?: number; type?: FileUploadType["type"] }

  mtype: IMChatMessage_MessageType
}

export enum MultipleRewardType {
  COMBINE = "COMBINE", // 合并转发
  ITEM_BY_ITEM = "ITEM_BY_ITEM", // 逐条转发
}

export type NormalMessageObject = Exclude<MessageObject, NotificationMessageObject | NullMessageObject>
export type NormalMessage = Exclude<Message, NotificationMessageObject | NullMessageObject>

export interface GroupQrCodeMessageProps {
  file: File
  isMediaFile: boolean
  fileType?: string
  enqueue: boolean
  imgInfo: ImageMessageObject
}
