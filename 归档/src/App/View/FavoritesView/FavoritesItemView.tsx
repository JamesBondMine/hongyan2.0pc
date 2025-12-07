import { EntityId } from "@reduxjs/toolkit"
import { useToggle } from "ahooks"
import { format } from "date-fns"
import React, { useCallback, useMemo, useState } from "react"
import { useTranslation } from "react-i18next"

import { ConfirmationModal, EntityAvatar, UserSelectModal } from "~/components"
import { TextMessage, type Message } from "~/entities"
import { useDeleteCollect, useTransmitMessage } from "~/hooks"
import { useCopyText } from "~/hooks/useCopyText"
import { CONVERSATION_TYPE, TYPE_MESSAGE_MAPPING } from "~/proto"
import { IMChatMessage_MessageType } from "~/proto/im_message"
import { CollectItem } from "~/services/java/biz-sdk/CollectService"
import { session } from "~/session"
import { Box, Grid } from "~/system"
import { getMessageFullContentOfAtTypeMessage } from "~/utils"

import { ReactComponent as FavoritesDeleteIcon } from "../assets/icon-favorites-delete.svg"
import { ReactComponent as FavoritesTransmitIcon } from "../assets/icon-favorites-transmit.svg"
import { ReactComponent as CopyIcon } from "../ChatViewContent/assets/copy.svg"
import { LocationMessageFragment } from "../ChatViewContent/LocationMessageFragment"

import { CardCollect } from "./comp/CardCollect"
import { FileCollect } from "./comp/FileCollect"
import { MediaCollect } from "./comp/MediaCollect"
import { TextCollect } from "./comp/TextCollect"
import { VoiceCollect } from "./comp/VoiceCollect"

export type CollectItemView = CollectItem & {
  message: Message
  id: EntityId
}

export type FavoritesItemViewProps = {
  item: CollectItemView
}

const componentMap: Record<string, any> = {
  TEXT: TextCollect,
  AT: TextCollect,
  LOCATION: LocationMessageFragment,
  FILE: FileCollect,
  CARD: CardCollect,
  VOICE: VoiceCollect,
}
const mediaTypeArr = ["VIDEO", "IMAGE"]

/**
 * 收藏功能视图
 *
 * @returns 收藏功能视图节点
 */
export const FavoritesItemView: React.FC<FavoritesItemViewProps> = ({ item }) => {
  const { t } = useTranslation()

  const {
    message,
    message: { type },
  } = item
  const [showModal, { setLeft: closeModal, setRight: openModal }] = useToggle(false)
  const [showTransmitModel, setShowTransmitModel] = useState(false)
  const [loading, setLoading] = useState(false)
  const deleteCollect = useDeleteCollect()
  // 移除收藏
  const onDeleteCollect = useCallback(() => {
    deleteCollect(item.collectId)
  }, [deleteCollect])
  // 处理时间
  const formattedDate = format(new Date(item.createTime), "yyyy-MM-dd HH:mm:ss")
  const transmitMessage = useTransmitMessage()

  // 复制文本
  const copyText = useCopyText()

  const media = useMemo(() => mediaTypeArr.includes(type), [type])
  const MessageComponent = componentMap[message.type]

  const openTransimitModal = () => {
    setShowTransmitModel(true)
  }
  const closeTransimitModal = () => {
    setShowTransmitModel(false)
  }

  const onTransimitCollect = async (selecteds: any[]) => {
    setLoading(true)
    const newsMessage = {
      ...message,
      body: { ...message.body, translate: "" },
      originFromUserId: message.fromUserId,
      fromUserId: session.userId,
    } as Message
    try {
      await transmitMessage([{ ...newsMessage }], selecteds)
      setShowTransmitModel(false)
    } catch (error) {
      console.log("error:", error)
    } finally {
      setLoading(false)
    }
  }

  return (
    <Grid px={20} pt={10}>
      <Grid justifyContent="space-between" display="flex" color="favorites.corporateNumber.helpColor">
        <Grid display="flex" container fontSize="13px" lineHeight="40px" fontWeight="400">
          <EntityAvatar entity={item} />
          <Box className="ellipsis" flex={1} px={10}>
            {item.nick}
          </Box>
        </Grid>
        <Grid container fontSize="12px" lineHeight="30px" fontWeight="400" px={10}>
          <Box>{formattedDate}</Box>
        </Grid>
      </Grid>
      <Grid
        pl={30}
        fontSize="12px"
        fontWeight="400"
        color="favorites.corporateNumber.titleColor"
        justifyContent="space-between"
        display="flex"
        flexDirection="row"
        alignItems="flex-end"
        borderBottom="1px solid #E7E7E7"
        paddingBottom={10}
      >
        <Box maxWidth="calc(100% - 120px)">
          {MessageComponent ? <MessageComponent message={message} /> : null}
          {media && <MediaCollect message={message} />}
        </Box>
        <Grid justifyContent="center" display="flex" minWidth={120} gap={10}>
          {(message.type === TYPE_MESSAGE_MAPPING[IMChatMessage_MessageType.TextMessage] ||
            message.type === TYPE_MESSAGE_MAPPING[IMChatMessage_MessageType.AtMessage]) && (
            <Box>
              <CopyIcon
                style={{ width: 22, height: 22, cursor: "pointer" }}
                onClick={() => {
                  const textMessage = message as TextMessage

                  if (textMessage.fromUserId === session.userId) {
                    let txt = textMessage.body.content

                    if (message.type === TYPE_MESSAGE_MAPPING[IMChatMessage_MessageType.AtMessage]) {
                      txt = getMessageFullContentOfAtTypeMessage(textMessage)
                    }

                    copyText(txt)

                    return
                  }

                  return copyText(textMessage.body.translate || textMessage.body.content)
                }}
              />
            </Box>
          )}
          <Box>
            <FavoritesTransmitIcon
              className="favorite-transmit-icon"
              onClick={openTransimitModal}
              style={{
                width: "22px",
                height: "22px",
                cursor: "pointer",
                display: "block",
              }}
            />
          </Box>
          <Box>
            <FavoritesDeleteIcon
              className="favorites-delete-icon"
              onClick={openModal}
              style={{
                width: "22px",
                height: "22px",
                cursor: "pointer",
                display: "block",
              }}
            />
          </Box>
        </Grid>
      </Grid>
      {showModal && (
        <ConfirmationModal onCancel={closeModal} onConfirm={onDeleteCollect} title={t("从收藏中删除")}>
          {t("确定将此内容从收藏中删除吗?")}
        </ConfirmationModal>
      )}
      {/* SIGN-收藏转发 */}
      {showTransmitModel && (
        <UserSelectModal
          title={t("转发")}
          type="selectMemberAndGroup"
          isLimitMessageInterval={true}
          confirmLoading={loading}
          onConfirm={(users) => {
            onTransimitCollect(
              users.map((x) => ({
                id: x.id,
                avatar: x.avatar,
                type: (x.type || "FRIEND") as CONVERSATION_TYPE,
                title: x.type === "GROUP" ? x.nickname : x.remarks || x.nickname || x.username,
              })),
            )
          }}
          onCancel={closeTransimitModal}
          addonNode={
            <Box px={15} py={10} fontSize={14} color="common.foreground" bgcolor="usersSelectionModal.background">
              {`[${t("转发")}]`}
            </Box>
          }
        />
      )}
    </Grid>
  )
}
