import React, { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { useTranslation } from "react-i18next"

import { ContextMenu, ContextMenuItem, EntityCard, SingleLineEllipsisGrid, UserType } from "~/components"
import { ALL_MEMBERS_ID } from "~/components/MessageTextArea/util"
import { DEFAULT_FRIEND_ID, getSystemDefaultAvatars, isDefaultFriend } from "~/constant"
import { Conversation, IGroupChat, IGroupType, User } from "~/entities"
import {
  useDoNotDisturb,
  useFetchGroup,
  useGetGroupById,
  useGetSpecificConversation,
  useGetUserById,
  useGetUserDisplayName,
  useGetConversationDraft,
  useConversationDraft,
  useMessageById,
  useMessageSummary,
  useSwitchConversation,
} from "~/hooks"
import { useUpdateSendFileAddOrEditVisible } from "~/hooks/addOrEdit/actionDispatchers"
import { useUpdateSendFileCostomLinkVisible } from "~/hooks/customLink/actionDispatchers"
import { useDeleteConversation } from "~/hooks/useDeleteConversation"
import { useGroupSendingSummery } from "~/hooks/useGroupSendingSummery"
import { useStickToTop } from "~/hooks/useStickToTop"
import { CONVERSATION_TYPE } from "~/proto"
import { DialogType } from "~/services/java/biz-sdk/DialogServie"
import { setDialogReadTag } from "~/services/java/dialogs"
import { fetchUserInfo, updateUserBlocked } from "~/services/java/users"
import { session } from "~/session"
import {
  deleteStateConversationMessages,
  getConversationsById,
  getCurrentConversationId,
  loadUser,
  updateLocationMessage,
} from "~/StateManager"
import { Grid, PopupAnchor } from "~/system"
import { getMessageVisible } from "~/thunks/messages/utils"
import { EntityId, formatConversationDate, getGeometry } from "~/utils"
import { clearConversationUnRead } from "~/utils/conversationRead"
import { normalize } from "~/utils/text"

import { ReactComponent as DoNotDisturbedIcon } from "./assets/icon-do-not-disturbed.svg"
import { MessageStatusIndicatorWrapper } from "./MessageStatusIndicatorWrapper"
/**
 * 会话面版卡片属性，可传入除 user 外的 EntityCard 的属性
 */
export type ConversationsPanelCardProps = {
  // 会话详情
  detailedConversation: Conversation
  // 当Anchor变化时
  onAnchorChange?: (anchor?: PopupAnchor) => void
  onClick?: () => void
  // 是否被选中（用于高亮）
  isSelected?: boolean
} & Omit<React.ComponentProps<typeof EntityCard>, "entity" | "title">

/**
 * 会话面版卡片
 *
 * @param props 会话面版卡片属性
 * @returns 会话面版卡片节点
 */
export const ConversationsPanelCard: React.FC<ConversationsPanelCardProps> = ({
  detailedConversation,
  onAnchorChange,
  onClick,
  isSelected,
  ...entityCardProps
}) => {
  const conv = getConversationsById(detailedConversation.id)
  const currentConversationId = getCurrentConversationId()
  const draftText: string = normalize(conv?.drafts)
  const isDraft: boolean = draftText.length > 0

  const { t } = useTranslation()
  // 更新群组信息
  const fetchGroup = useFetchGroup()
  // 切换好友会话
  const updateSendFileCostomLinkVisible = useUpdateSendFileCostomLinkVisible()
  const updateSendFileAddOrEditVisible = useUpdateSendFileAddOrEditVisible()
  const switchConversation = useSwitchConversation()

  // 是否支付助手
  const isPaymentNotice = [DialogType.PAYMENT_NOTICE].includes(detailedConversation.dialogType)
  // 是否群发助手
  const isGroupSending = [DialogType.GROUP_SENDING_ASSISTANT, DialogType.SYSTEM_ANNOUNCEMENT].includes(
    detailedConversation.dialogType,
  )

  // 点击会话
  const handleConversationClick = (type: CONVERSATION_TYPE, id: EntityId) => async () => {
    // 如果已被选中，则无需处理切换逻辑，避免路由变更导致不必要的副作用
    if (isSelected) return

    // 切换会话隐藏 自定义链接弹窗
    updateSendFileCostomLinkVisible(false)
    updateSendFileAddOrEditVisible(false)

    // 记录点击会话
    switchConversation(detailedConversation.id)
    // 手动切换会话，清空定位会话消息记录
    updateLocationMessage()
    // 清空会话内状态树消息
    deleteStateConversationMessages(detailedConversation.id)

    // 非群发助手
    if (detailedConversation.dialogType !== DialogType.GROUP_SENDING_ASSISTANT) {
      if (type === CONVERSATION_TYPE.FRIEND && !isDefaultFriend(id as string)) {
        loadUser({ id, withFriend: true })
        // 更新用户信息
        fetchUserInfo(id)
        // 更新好友拉黑状态
        updateUserBlocked(id)
      } else if (type === CONVERSATION_TYPE.GROUP) {
        fetchGroup(id)
      }

      if (
        (type === CONVERSATION_TYPE.FRIEND && !isDefaultFriend(id as string)) ||
        type === CONVERSATION_TYPE.GROUP ||
        (type === CONVERSATION_TYPE.FRIEND && id === DEFAULT_FRIEND_ID.PAYMENT_NOTICE)
      ) {
        // 清除会话未读数
        clearConversationUnRead(detailedConversation)
      }
    }

    onClick?.()
  }

  const { type, latestMessageId, latestMessageTimestamp, avatar } = detailedConversation
  const message = useMessageById(String(latestMessageId), String(detailedConversation.id))
  const messageSummary = useMessageSummary(detailedConversation.latestMessageId, true, detailedConversation.id, message)

  const groupSendingSummery = useGroupSendingSummery(message)

  const user = useGetUserById(detailedConversation.targetId)
  const group = useGetGroupById(detailedConversation.targetId)

  const entity = useMemo(() => {
    const base = { type, avatar }

    if (getSystemDefaultAvatars(detailedConversation.targetId)) {
      return {
        type,
        avatar: getSystemDefaultAvatars(detailedConversation.targetId),
        targetId: detailedConversation.targetId,
        id: detailedConversation.targetId,
        dialogType: detailedConversation.dialogType,
        nickname: detailedConversation.name,
        onlineStatus: false,
        remarks: undefined,
        stickToToped: false,
        localAvatar: true,
        username: detailedConversation.targetId,
      } as UserType
    }

    return detailedConversation.type === CONVERSATION_TYPE.FRIEND
      ? ({ ...base, ...user, hiddenRoleLabel: true } as UserType)
      : ({ ...base, ...group, hiddenRoleLabel: true, type } as IGroupType)
  }, [type, avatar, detailedConversation, user, group])

  // 展示右键菜单
  const [contextMenuAnchor, setContextMenuAnchor] = useState<PopupAnchor>()
  const cardRef = useRef<HTMLDivElement>(null)
  const onContextMenu = useCallback(() => {
    const avatarGeometry = getGeometry(cardRef, ".zero-card-avatar .zero-entity-avatar")

    if (avatarGeometry) {
      const { right: anchorX, bottom: anchorY } = avatarGeometry
      requestAnimationFrame(() =>
        setContextMenuAnchor(!isGroupSending && !isPaymentNotice ? { anchorX, anchorY } : undefined),
      )
    }
  }, [])

  // 右键菜单展示时
  useEffect(() => {
    onAnchorChange?.(contextMenuAnchor)
  }, [contextMenuAnchor, onAnchorChange])

  // 免打扰
  const doNotDisturbed = entity?.doNotDisturbed
  const doNotDisturb = useDoNotDisturb(detailedConversation)
  const onDoNotDisturbClick = useCallback(
    async () => void doNotDisturb(!doNotDisturbed),
    [doNotDisturb, doNotDisturbed],
  )

  // 置顶
  const stickToTop = useStickToTop(detailedConversation)
  const onStickToTopClick = useCallback(async () => {
    void stickToTop(!detailedConversation.pinnedTime)
  }, [detailedConversation, stickToTop])

  // 删除对话
  const deleteConversation = useDeleteConversation()
  const onDeleteClick = useCallback(async () => {
    void deleteConversation(detailedConversation)
    // await messages.clearMessage(detailedConversation)
  }, [deleteConversation, detailedConversation])

  const TitleAddonNode = useMemo(() => {
    if (!detailedConversation) return null

    const timeStamp = detailedConversation.latestMessageTimestamp

    return timeStamp ? (
      <Grid typography="entityCardContent" color="entityCard.foregroundContent">
        {formatConversationDate(timeStamp)}
      </Grid>
    ) : null
  }, [detailedConversation])

  const contentNode = useMemo(() => {
    if (!latestMessageId && !isDraft) {
      return (
        <Grid typography="entityCardContent" color="entityCard.foregroundContent" container>
          {t("[暂无新消息]")}
        </Grid>
      )
    }

    if (isGroupSending) {
      return message ? (
        <Grid
          container={true}
          flexWrap="nowrap"
          alignItems="center"
          gap={4}
          // title={TYPE_MESSAGE_MAPPING[latestGroupSendingMessage?.mtype]}
        >
          <Grid typography="entityCardContent" color="entityCard.foregroundContent" container>
            <SingleLineEllipsisGrid ml={5}>{groupSendingSummery() || t("[暂无新消息]")}</SingleLineEllipsisGrid>
          </Grid>
        </Grid>
      ) : (
        <Grid typography="entityCardContent" color="entityCard.foregroundContent" container>
          {t("[暂无新消息]")}
        </Grid>
      )
    } else {
      // 撤回消息
      const isRecall = message?.type === "RECALL"
      // 操作者和被操作者在可见列表或者未开启群消息提示开关时，消息才能展示
      const isShowRecallMessage = isRecall && getMessageVisible(message.body?.informUid, message.body?.informSwitch)

      const isAtMe =
        message?.type === "AT" &&
        (message?.body?.atRecord?.[session.userId] !== undefined || message?.body?.atRecord?.[ALL_MEMBERS_ID])

      const showDraft = isDraft && detailedConversation.id !== currentConversationId
      const showMessage = message && (!isDraft || detailedConversation.id === currentConversationId)
      const showEmpty = !showDraft && !message

      // 文本中有换行。面板进行换行
      return (
        <>
          {showDraft && (
            <Grid
              typography="entityCardContent"
              color="entityCard.foregroundContent"
              container
              flexWrap="nowrap"
              alignItems="center"
            >
              <Grid flexShrink={0} color="error.main">
                [{t("草稿")}]
              </Grid>
              {/* emoji 表情图片需要渲染为 html */}
              <SingleLineEllipsisGrid flexGrow={1} dangerouslySetInnerHTML={{ __html: draftText }} />
            </Grid>
          )}
          {showMessage && (
            <Grid container={true} flexWrap="nowrap" alignItems="center" gap={4}>
              <MessageStatusIndicatorWrapper conversationType={type} latestDetailedMessage={message} />
              {
                // @ts-ignore
                message.body?.status !== 2 ? (
                  <Grid typography="entityCardContent" color="entityCard.foregroundContent" container>
                    {isAtMe && (
                      <Grid color={detailedConversation.unreadCount ? "error.main" : ""}>[{t("有人@我")} ]</Grid>
                    )}
                    <Grid sx={{ width: isAtMe ? `calc(100% - 60px)` : "auto" }}>
                      {/* emoji 表情图片需要渲染为 html */}
                      <SingleLineEllipsisGrid
                        dangerouslySetInnerHTML={{
                          __html: isRecall
                            ? isShowRecallMessage
                              ? t("撤回了一条消息")
                              : ""
                            : messageSummary || t("[暂无新消息]"),
                        }}
                      />
                    </Grid>
                  </Grid>
                ) : (
                  <Grid typography="entityCardContent" color="entityCard.foregroundContent" container>
                    [通话已经结束]
                  </Grid>
                )
              }
            </Grid>
          )}
          {showEmpty && (
            <Grid typography="entityCardContent" color="entityCard.foregroundContent" container>
              {t("[暂无新消息]")}
            </Grid>
          )}
        </>
      )
    }
  }, [
    latestMessageId,
    isDraft,
    isGroupSending,
    t,
    message,
    groupSendingSummery,
    detailedConversation.id,
    detailedConversation.unreadCount,
    currentConversationId,
    draftText,
    type,
    messageSummary,
  ])

  const getUserDisplayName = useGetUserDisplayName()
  const getSpecificConversationTitle = useGetSpecificConversation(detailedConversation)

  const title = useMemo(() => {
    if (getSpecificConversationTitle) {
      const groupEntity = entity as IGroupChat

      if (entity.type === CONVERSATION_TYPE.GROUP && groupEntity.name) return groupEntity.name

      return (
        (!isDefaultFriend(entity.id) && getUserDisplayName(entity as User)) ||
        getSpecificConversationTitle.remarks ||
        getSpecificConversationTitle.name
      )
    }
  }, [entity, getSpecificConversationTitle, getUserDisplayName])

  const IS_SHOW = useMemo(() => {
    const IDS = [DEFAULT_FRIEND_ID.SYSTEM_ANOUNCEMENT, DEFAULT_FRIEND_ID.FILE_ASSISTANT]

    return !IDS.includes(entity.id as string)
  }, [entity])

  // true代表已读状态，false代表未读状态
  const isDoneRead = useMemo(() => {
    // readTag 0代表正常；1代表标记未读
    if (detailedConversation.unreadCount || detailedConversation.readTag) {
      return false
    }

    return true
  }, [detailedConversation])

  // 修改未读状态
  const handleChangeReagTag = async (readTag: number) => {
    try {
      await setDialogReadTag({
        dialogType: detailedConversation.dialogType,
        peerUid: String(detailedConversation.targetId),
        readTag,
      })
    } catch (error) {
      console.log(error)
    }
  }

  // 标为已读
  async function onDoneRead() {
    // 清除会话未读数
    clearConversationUnRead(detailedConversation)
  }

  return (
    <>
      {/* 依据 isSelected 决定 bgcolor，优先使用传入的 entityCardProps.bgcolor */}
      <EntityCard
        ref={cardRef}
        entity={entity}
        gap={12}
        whetherDisplayOnlineStatus={false}
        badgeNumber={detailedConversation.unreadCount || detailedConversation.readTag}
        color="common.foreground"
        title={title}
        titleNodeProps={{ fontWeight: 500 }}
        titleAddonNode={TitleAddonNode}
        contentNode={contentNode}
        contentAddonNode={doNotDisturbed && <DoNotDisturbedIcon />}
        width="100%"
        px={12}
        py={16}
        sx={{ cursor: "pointer" }}
        onClick={handleConversationClick(type, detailedConversation.targetId)}
        onContextMenu={onContextMenu}
        // 明确设置 bgcolor，避免外部每次传入不同引用导致不必要重渲染
        bgcolor={entityCardProps.bgcolor ?? (isSelected ? "card.backgroundSelected" : undefined)}
        {...entityCardProps}
      />

      <ContextMenu setAnchor={setContextMenuAnchor} anchor={contextMenuAnchor}>
        {!isGroupSending && !isPaymentNotice && (
          <Grid container flexDirection="column" p={10} gap={6}>
            <ContextMenuItem onClick={onStickToTopClick}>
              {detailedConversation.pinnedTime ? t("取消置顶") : t("置顶")}
            </ContextMenuItem>
            {IS_SHOW && (
              <>
                <ContextMenuItem onClick={isDoneRead ? () => handleChangeReagTag(1) : onDoneRead}>
                  {isDoneRead ? t("标为未读") : t("标为已读")}
                </ContextMenuItem>
                <ContextMenuItem onClick={onDoNotDisturbClick}>
                  {doNotDisturbed ? t("开启通知") : t("免打扰")}
                </ContextMenuItem>
                <ContextMenuItem onClick={onDeleteClick}>{t("删除")}</ContextMenuItem>
              </>
            )}
          </Grid>
        )}
      </ContextMenu>
    </>
  )
}

export const MemoedConversationsPanelCard = React.memo(ConversationsPanelCard)
