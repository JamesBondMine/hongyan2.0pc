import { useCallback, useContext, useMemo } from "react"
import { useTranslation } from "react-i18next"
import { useDispatch } from "react-redux"

import { OperationType } from "~/App/View/ChatTitle/types"
import { RecallMenuItem } from "~/App/View/MessageMenu/RecallMenuItem"
import { ContextMenu, ContextMenuItem, Divider } from "~/components"
import { URL_REG_EXP } from "~/constant"
import type { EntityPopup, Message } from "~/entities"
import {
  useFlashToast,
  useGeometry,
  useGetMessageStatus,
  useMessageStatusTypeValidator,
  useResetSelectedMessages,
  useSaveCollect,
  useUpdateMultipleSelectVisible,
  useUpdateSelectedMessages,
} from "~/hooks"
import { CustomLinkContext } from "~/Provider/CustomLinkProvider"
import { bizClient } from "~/services/java/clients"
import { session } from "~/session"
import {
  conversationModule,
  popupModule,
  setConversationQuotedId,
  setDeleteConfirmationModal,
  setEmojiModel,
  setMessageForwardDialog,
} from "~/StateManager"
import { setEmojiDetail } from "~/store/EmojiSlice"
import { Grid } from "~/system"
import { isShowErrorMessage } from "~/utils/service"
import { NormalMessage } from "~/utils/types"
import { useCurrentRoleConfigById, useTranslationSwitch } from "~/websocket/hooks/useCurrentUserRoleConfig"

import { CopyMenuItem } from "./CopyMenuItem"
import { TranslateMenuItem } from "./TranslateMenuItem"

/**
 * 消息菜单属性，可传入除 children 外的 ContextMenu 的属性
 */
export type MessageMenuProps = {
  // 消息
  message: Message
} & Omit<React.ComponentProps<typeof ContextMenu>, "children">
type EmojiPackProps = {
  ext: string
  id: string
  img: string
  isStickersSet: boolean
  name: string
  thumbImg: string
  stickersKey: string
}
/**
 * 消息菜单
 *
 * @param props 消息菜单属性
 * @returns 消息菜单节点
 */
export const MessageMenu: React.FC<MessageMenuProps> = ({ message, setAnchor, ...contextMenuProps }) => {
  const { t } = useTranslation()
  const dispatch = useDispatch()
  const flashToast = useFlashToast()
  const getMessageStatus = useGetMessageStatus()
  const status = useMemo(
    () => getMessageStatus(message.id, message.readStatus) || message.messageFailed || 0,
    [getMessageStatus, message.id],
  )
  const messageStatusTypeValidator = useMessageStatusTypeValidator()
  const { isNumberType, isLessZero } = messageStatusTypeValidator(status)
  const updateMultipleSelectVisible = useUpdateMultipleSelectVisible()
  const updateSelectedMessages = useUpdateSelectedMessages()
  const resetSelectedMessages = useResetSelectedMessages()
  const saveCollect = useSaveCollect()
  const { setAddOrEditVisible, setOperationType, setCurrentLink, setSaveAsLinkType } = useContext(CustomLinkContext)

  const isCardMessage = useMemo(() => {
    return ["CARD", "GAME_STICKERS", "FORWARD"].includes(message.type)
  }, [message])

  const linkInMessage = useMemo(
    () => (message.type === "TEXT" || message.type === "AT") && URL_REG_EXP.test(message.body.content),
    [message],
  )

  // 转发操作
  const bodyGeometry = useGeometry(document.querySelector("body"))
  const viewGeometry = useGeometry(document.getElementById("layout-view"))

  const onClickForward = useCallback(() => {
    if (!bodyGeometry || !viewGeometry) {
      return
    }

    const { middle: anchorY } = bodyGeometry
    const { center: anchorX } = viewGeometry
    const dialog: EntityPopup<Message> = {
      entity: message,
      anchorX,
      anchorY,
      placementX: "CENTER",
      placementY: "MIDDLE",
    }
    popupModule.dispatch(setMessageForwardDialog(dialog))

    setAnchor(undefined)
  }, [bodyGeometry, viewGeometry, message, setAnchor])

  // 引用操作
  const onClickReference = useCallback(() => {
    conversationModule.dispatch(setConversationQuotedId(message.conversationId, message.id))
  }, [message])
  // 添加操作
  const addFavoriteEmojiRequest = async (EmojiContent: EmojiPackProps) => {
    const params = {
      stickersKey: EmojiContent.stickersKey || EmojiContent.id,
      userUid: session.userId,
      contentUrl: EmojiContent.img,
      thumbUrl: EmojiContent.thumbImg,
    }
    try {
      const addEmojiRequest = await bizClient.stickersCollect.AddFavoiteEmojiRequest({ ...params })

      if (addEmojiRequest) {
        return flashToast(t("添加成功"))
      }
    } catch (error: any) {
      if (error.message === "该资源已添加过") {
        return flashToast(t("请勿重复添加"))
      } else {
        return flashToast(t("添加失败"))
      }
    }
  }
  // 收藏操作
  const onClickCollect = useCallback(() => {
    if (message.ackMsgId) {
      saveCollect(message.conversationType === "GROUP" ? "GROUP_CHAT" : "SINGLE_CHAT", message.ackMsgId)
    } else {
      flashToast("缺少ackId")
    }
  }, [message])

  // 角色 删除消息
  const { roleConfig } = useCurrentRoleConfigById()
  const isShowTranslation = useTranslationSwitch()

  const { deleteMessage, remoteDeleteMessage } = roleConfig || ({} as unknown)
  const showDeleteMessage = useMemo(() => {
    if (!deleteMessage?.configValue && !remoteDeleteMessage?.configValue) {
      return false
    }

    return true
  }, [deleteMessage?.configValue, remoteDeleteMessage?.configValue])
  const saveAsLink = () => {
    setOperationType?.(OperationType.ADD)
    setSaveAsLinkType?.("3")
    setCurrentLink?.({
      // @ts-ignore
      tagUrl: message.body?.content,
    })
    setAddOrEditVisible?.(true)
  }

  // 删除操作
  const onClickDelete = useCallback(() => {
    popupModule.dispatch(setDeleteConfirmationModal([message.id]))
  }, [message])

  const onClickMultiSelect = () => {
    resetSelectedMessages()
    updateSelectedMessages(message as NormalMessage, true)
    updateMultipleSelectVisible(true)
  }

  const baseMenuTypes = ["TEXT", "AT"]
  const isCopyMenu = [...baseMenuTypes, "IMAGE"].includes(message.type)
  const isTranslateMenu = isShowTranslation && baseMenuTypes.includes(message.type)

  if (["NET_CALL"].includes(message.type) && showDeleteMessage) {
    return (
      <ContextMenu setAnchor={setAnchor} {...contextMenuProps}>
        <Grid container flexDirection="column" p={10} gap={6}>
          <ContextMenuItem onClick={onClickDelete}>{t("删除")}</ContextMenuItem>
        </Grid>
      </ContextMenu>
    )
  }

  //跳转表情详情页操作
  const goDetailEmo = async () => {
    const res = {
      isMoreEmoji: false,
      onClick: false,
      type: "chat",
    }
    try {
      const result = await await bizClient.stickersSet.getInfoByStickersId(session.userId, (message.body as any).id)

      dispatch(setEmojiDetail(result))
      popupModule.dispatch(setEmojiModel({ ...res, ...result }))
    } catch (error: any) {
      if (isShowErrorMessage(error)) {
        flashToast(error.message)
      }
    }
  }

  return (
    <>
      <ContextMenu setAnchor={setAnchor} {...contextMenuProps}>
        <Grid container flexDirection="column" p={10} gap={6}>
          {isCopyMenu && <CopyMenuItem message={message} />}
          {isNumberType && !isLessZero && !["NET_CALL"].includes(message.type) && (
            <>
              {["SRICKERS"].includes(message.type) && (
                <ContextMenuItem onClick={() => addFavoriteEmojiRequest(message.body as unknown as EmojiPackProps)}>
                  {t("添加")}
                </ContextMenuItem>
              )}
              {message.type === "SRICKERS" && (message.body?.isStickersSet || message.body?.is_stickers_set) && (
                <ContextMenuItem onClick={goDetailEmo}>{t("表情包")}</ContextMenuItem>
              )}

              <ContextMenuItem onClick={onClickReference}>{t("引用")}</ContextMenuItem>

              {!["GAME_STICKERS", "CARD", "FORWARD"].includes(message.type) && (
                <ContextMenuItem onClick={onClickMultiSelect}>{t("多选")}</ContextMenuItem>
              )}

              {isCardMessage ? null : <ContextMenuItem onClick={onClickForward}>{t("转发")}</ContextMenuItem>}

              <RecallMenuItem message={message} />

              {isTranslateMenu && <TranslateMenuItem message={message} />}

              {!["FORWARD", "SRICKERS", "GAME_STICKERS", "CARD"].includes(message.type) && (
                <ContextMenuItem onClick={onClickCollect}>{t("收藏")}</ContextMenuItem>
              )}
              {linkInMessage && <ContextMenuItem onClick={saveAsLink}>{t("存为")}</ContextMenuItem>}
            </>
          )}
          {showDeleteMessage && (
            <>
              <Divider my={3.75} />
              <ContextMenuItem onClick={onClickDelete}>{t("删除")}</ContextMenuItem>
            </>
          )}
        </Grid>
      </ContextMenu>
    </>
  )
}
