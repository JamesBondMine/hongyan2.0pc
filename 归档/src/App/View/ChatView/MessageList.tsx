import { EntityId } from "@reduxjs/toolkit"
import { useToggle } from "ahooks"
import { debounce } from "lodash"
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { useTranslation } from "react-i18next"
import { RemoveScroll } from "react-remove-scroll"
import { Virtuoso, VirtuosoHandle } from "react-virtuoso"

import { AvatarContextMenu } from "~/App/View/AvatarContextMenu"
import { GroupMemberClearModal } from "~/components"
import GroupMutedModal from "~/components/GroupMutedModal"
import { GROUP_SWITCH_ENUM, isDefaultFriend } from "~/constant"
import { GroupMember, Message, MessageSendFailedReason, parseConversationId, User } from "~/entities"
import {
  useConversationMessageList,
  useDetailedGroupMemberRecord,
  useFetchGroup,
  useFlashToast,
  useGetGroupById,
  useGetMessageStatus,
  useGetUserById,
  useMessageStatusTypeValidator,
  useMultipleSelectVisible,
  useResetSelectedMessages,
  useSendInvitation,
} from "~/hooks"
import { CONVERSATION_TYPE } from "~/proto"
import {
  deleteStateConversationMessages,
  updateConversationMessage,
  updateLocationMessage,
  useMessageModel,
  usePopupModule,
} from "~/StateManager"
import { Grid, PopupAnchor } from "~/system"
import { getMessageVisible } from "~/thunks/messages/utils"
import { customEvents, getOneGroupChatMemberById, isRegularMember, MessageType } from "~/utils"
import { setReadStatus } from "~/utils/handleMessageRead"
import { NormalMessage } from "~/utils/types"
import { useCurrentRoleConfigById } from "~/websocket/hooks/useCurrentUserRoleConfig"

import { MemoedChatViewCard } from "../MemoedChatViewCard"
import { MessageMenu } from "../MessageMenu"

import ClearUserMessagesModal from "./components/ClearUserMessagesModal"

// 是否去往底部， 当前滚动不在底部时 为 false 发送消息设置为 true
type MessageListProps = {
  isToBottom: boolean
  currentConversationId: EntityId
  setIsToBottom: (val: boolean) => void
  selectedATMember: (id: EntityId) => void
}

// 消息列表
export function MessageList(props: MessageListProps) {
  const { isToBottom, currentConversationId, setIsToBottom, selectedATMember } = props
  const [conversationType, targetId] = parseConversationId(currentConversationId)

  const messagesContainerRef = useRef<VirtuosoHandle>(null)
  // 记录上一次是否在底部，用于容错 Virtuoso 的短暂误判
  const wasAtBottomRef = useRef(true)
  // 延迟更新定时器，用于区分用户主动滚动和 Virtuoso 高度计算导致的短暂变化
  const atBottomTimeoutRef = useRef<NodeJS.Timeout | null>(null)
  // 从角色中判断 是否允许群成员信息
  const { roleConfig: groupSecurity } = useCurrentRoleConfigById("groupSecurity")
  const group = useGetGroupById(targetId)
  const groupMembers = useDetailedGroupMemberRecord(currentConversationId)
  const user = useGetUserById(targetId)

  // 会话定位消息
  const locationMessage = useMessageModel("locationMessage")
  // 定位消息状态
  const [isInitLocation, setIsInitLocation] = useState(false)
  // 定位消息是否已闪烁
  const [isLocationBlink, setIsLocationBlink] = useState(false)
  // 记录初始状态，开始未滚动到最底部时，拦截其他操作
  const [isScrollBottom, setIsScrollBottom] = useState(false)
  // 永久禁言成员ID
  const [mutedMemberItemId, setMutedMemberItemId] = useState<EntityId | undefined>()
  // 删除成员全部消息
  const [deleteMsgMemberId, setDeleteMsgMemberId] = useState<{ targetId: string; name: string }>()

  // 记录分页请求前messages总数和是否需要定位
  const [recordPreviousMessages, setRecordPreviousMessages] = useState({
    index: 0,
    isLocation: false,
  })
  const [showRemoveMembersConfirmModal, { setLeft: closeModal, setRight: openModal }] = useToggle(false)

  const [removeId, setRemoveId] = useState<EntityId>()
  const translationConfigModalState = usePopupModule("translationConfigModal")
  useEffect(() => {
    setMessageMenuProps(undefined)
  }, [translationConfigModalState])
  // 右击-消息/头像 操作菜单
  const [messageMenuProps, setMessageMenuProps] = useState<{
    anchor: PopupAnchor
    message: Message
    type?: "avatarNode"
    // 群成员是否在群内
    isInGroup?: boolean
  }>()

  // 加载当前会话 Message
  const fetchGroup = useFetchGroup()
  const {
    conversationMessages,
    isLoading,
    getFirstPageMessage,
    getNextPageMessage,
    loadPrevPageMessage,
    loadNextPageMessage,
    initialize,
  } = useConversationMessageList(currentConversationId)

  // 单聊被删除好友发送消息时提示请先添加好友
  const sendInvitation = useSendInvitation()

  const handleOpenModal = (id: EntityId) => {
    setRemoveId(id)
    openModal()
  }

  function handleMutedMemberItem(id: EntityId) {
    setMutedMemberItemId(id)
  }
  function handleDeleteMsgMember(user: { targetId: string; name: string }) {
    setDeleteMsgMemberId(user)
  }
  function closeMutedMemberItem() {
    setMutedMemberItemId(undefined)
  }
  function closeDeleteMsgMemberItem() {
    setDeleteMsgMemberId(undefined)
  }

  // 当前用户在群成员角色
  const currentUserInGroupMemberRole = group?.currentUserRole

  const currentFormatMessages = useMemo<Message[]>(() => {
    if (conversationMessages.length) {
      return conversationMessages
        .filter((message) => {
          // 消息通知后台控制是否关闭 - 不过滤历史消息，需要过滤时，打开以下注释
          // if (group?.groupInformStatus === 0) {
          //   const isGroupNotification =
          //     (message?.type === "NOTIFICATION" || message?.type === "GROUP_NOTIFICATION") &&
          //     message.body?.type === "GROUP" &&
          //     GROUP_NOTICE_NOSHOW_MESSAGE_TYPE.includes(message.body?.event?.type)

          //   if (isGroupNotification) return false
          // }

          // 操作者和被操作者在可见列表或者未开启群消息提示开关时，消息才能展示
          if (message?.type === "RECALL") {
            const { informUid, informSwitch } = message.body || {}

            return getMessageVisible(informUid, informSwitch)
          }

          return true
        })
        .map<Message>((message) => {
          const memberUser = groupMembers[message.fromUserId]

          // groupSecurity?.configValue ? !groupSecurity?.configValue : isPrivateChat,
          // 当前信息为系统信息时，不允许点头像
          let isPrivateChat = isDefaultFriend(message.fromUserId)

          // 非系统信息 且为普通群成员时
          if (!isPrivateChat && currentUserInGroupMemberRole && isRegularMember(currentUserInGroupMemberRole)) {
            isPrivateChat = !!group?.isPrivateChat
          }

          // 用户角色控制
          if (groupSecurity?.configValue) {
            isPrivateChat = !groupSecurity?.configValue
          }

          return {
            ...message,
            senderGroupMemberInfo: { ...(memberUser as GroupMember), isPrivateChat },
            currentUserInGroupMemberRole,
          }
        })
    }

    return []
  }, [conversationMessages, groupMembers, group?.isPrivateChat, currentUserInGroupMemberRole])

  // 初始化消息位置
  const initMessageListIndex = useMemo(() => {
    if (currentFormatMessages.length <= 1) return 0

    return currentFormatMessages.length - 1
  }, [currentFormatMessages])

  const resetSelectedMessages = useResetSelectedMessages()
  const getMessageStatus = useGetMessageStatus()
  const messageStatusTypeValidator = useMessageStatusTypeValidator()
  const flashToast = useFlashToast()
  const { t } = useTranslation()

  const onContextMenu = useCallback(
    (message: Message, type?: "avatarNode") => (event: React.MouseEvent) =>
      requestAnimationFrame(async () => {
        let isInGroup = true

        // 群主或管理员 才可以点头像右击
        if (type === "avatarNode") {
          if (!group) return false

          // 只有在群内当前用户才可以点头像
          if (!currentUserInGroupMemberRole) {
            isInGroup = false
          } else {
            const groupMemberRes = await getOneGroupChatMemberById(message.targetId, message.fromUserId)

            // 发送消息的人 有可能不在群内
            if (!groupMemberRes) {
              isInGroup = false
            }
          }
        }

        const { pageX: anchorX, pageY: anchorY } = event
        const anchor = { anchorX, anchorY }
        setMessageMenuProps({ anchor, message, type, isInGroup })
      }),
    [currentUserInGroupMemberRole],
  )

  const onSendInvitationClick = useCallback(
    (event: React.MouseEvent) => {
      event.preventDefault()
      // 获取当前会话
      // const currentConversation = getCurrentConversation()

      // if (!currentConversation) return

      // const targetUser = getUserById(currentConversation.targetId)

      if (!user) return

      // onSendInvitationClick触发的时候一定对方是自己的好友且自己不是对方的好友
      // 这里不能用useIsFriend判断是否好友，useIsFriend判断的是对方是否是自己的好友，这样判断返回结果恒为好友，直接发送好友请求就可以
      void sendInvitation(user)
    },
    [sendInvitation, user],
  )

  const getItemContent = useCallback(
    (index: number, message: Message) => {
      const previousMessageTimestamp = currentFormatMessages[index - 1]?.timestamp || 0
      // 是否展示定位闪烁动画
      const locationMessageBlinkAnimate = locationMessage
        ? !isLocationBlink && locationMessage.id === message.id
        : false

      return (
        <MemoedChatViewCard
          key={message.id}
          message={message}
          index={index}
          isFriendConversation={conversationType === CONVERSATION_TYPE.FRIEND}
          previousMessageTimestamp={previousMessageTimestamp}
          onSendInvitationClick={onSendInvitationClick}
          messageMenuProps={messageMenuProps}
          setMessageMenuProps={setMessageMenuProps}
          onContextMenu={onContextMenu(message)}
          onAvatarContextMenu={onContextMenu(message, "avatarNode")}
          groupMembers={groupMembers}
          setIsInitLocation={setIsInitLocation}
          setIsLocationBlink={setIsLocationBlink}
          locationMessageBlinkAnimate={locationMessageBlinkAnimate}
          isShowActivityLevel={
            conversationType === CONVERSATION_TYPE.FRIEND ? GROUP_SWITCH_ENUM.CLOSE : group?.isActiveEnabled
          }
        />
      )
    },
    [
      messageMenuProps,
      currentFormatMessages,
      onContextMenu,
      onSendInvitationClick,
      groupMembers,
      locationMessage,
      isLocationBlink,
      group?.isActiveEnabled,
    ],
  )

  // 绑定监听，在其他地方更新当前会话 消息列表,只获取最新的，截止到当前列表最新的，最多500条
  const updateMessageHistory = useCallback(() => {
    if (locationMessage) {
      // 清除定位展示，以及会话消息
      updateLocationMessage()
      // 清空会话内状态树消息
      deleteStateConversationMessages(currentConversationId)
    }

    // getNextPageMessage("1" as unknown as number) // 为了和数字类型1产生区别 是useEffect生效
    // 更新第一页消息数据
    getFirstPageMessage()

    if (conversationType === CONVERSATION_TYPE.GROUP) {
      fetchGroup(targetId)
    }
  }, [currentConversationId, locationMessage])

  useEffect(() => {
    // 添加事件监听器
    window.addEventListener(customEvents.MESSAGE_HISTORY, updateMessageHistory)
    window.addEventListener(customEvents.SCROLL_TO_BOTTOM, scrollToBottom)
    window.addEventListener(customEvents.CLEAR_MESSAGE_LIST, resetHistoryMessages)

    // 移除事件监听器
    return () => {
      window.removeEventListener(customEvents.MESSAGE_HISTORY, updateMessageHistory)
      window.removeEventListener(customEvents.SCROLL_TO_BOTTOM, scrollToBottom)
      window.removeEventListener(customEvents.CLEAR_MESSAGE_LIST, resetHistoryMessages)
    }
  }, [updateMessageHistory])

  useEffect(() => {
    setIsScrollBottom(Boolean(locationMessage))
    setRecordPreviousMessages({ index: 0, isLocation: false })
  }, [currentConversationId])

  useEffect(() => {
    const { index, isLocation } = recordPreviousMessages

    if (!isLoading && isLocation) {
      const messagesTotal = currentFormatMessages.length
      // 向上加载后，保证滚动位置不变
      const toIndex = messagesTotal - index

      if (toIndex > 0) {
        // console.log("跳转", toIndex, index, messagesTotal)
        scrollToIndex(toIndex, "start", "auto")
      } else if (index === messagesTotal) {
        // 因后端最后一次查询不一定给予空数组，所以此次返回需要手动清理记录
        setRecordPreviousMessages({ index: 0, isLocation: false })
      }
    }
  }, [currentFormatMessages, isLoading])

  const getShowRemoveMenu = () => {
    const removeMemberRole = messageMenuProps?.message?.senderGroupMemberInfo?.role //被移除人的身份
    // currentUserInGroupMemberRole： 操作人身份
    // removeMemberRole： 被操作人身份

    if (!currentUserInGroupMemberRole) return false

    if (isRegularMember(currentUserInGroupMemberRole)) return false

    if (currentUserInGroupMemberRole === "OWNER") return true

    if (currentUserInGroupMemberRole === "ADMIN" && removeMemberRole === "MEMBER") return true

    return false
  }

  const contextMenuNodes = useMemo(() => {
    if (messageMenuProps) {
      let menuNodes = <MessageMenu {...messageMenuProps} setAnchor={setMessageMenuProps} />

      if (messageMenuProps.type === "avatarNode") {
        menuNodes = (
          <AvatarContextMenu
            message={messageMenuProps.message}
            anchor={messageMenuProps.anchor}
            isInGroup={messageMenuProps.isInGroup}
            setAnchor={setMessageMenuProps}
            selectedATMember={selectedATMember}
            onRemoveGroup={handleOpenModal}
            onMutedMemberGroup={handleMutedMemberItem}
            onDelMsgMemberId={handleDeleteMsgMember}
            showRemoveMenu={getShowRemoveMenu()}
          />
        )
      }

      return (
        <Grid sx={{ width: "100%", height: "100%", position: "absolute" }}>
          <RemoveScroll>{menuNodes}</RemoveScroll>
        </Grid>
      )
    }

    return null
  }, [messageMenuProps])

  // 重置列表的历史消息
  const resetHistoryMessages = () => {
    initialize()
  }

  // 滚动到消息列表底部
  const scrollToBottom = () => {
    scrollToIndex(999, "end", "auto")
  }
  const scrollToIndex = (index: number, align: "start" | "center" | "end", behavior: "smooth" | "auto") => {
    if (messagesContainerRef && messagesContainerRef.current) {
      messagesContainerRef.current.scrollToIndex({ index, align, behavior })
      setRecordPreviousMessages({ index: 0, isLocation: false })
    }
  }

  // 针对消息已读处理 单个或批量处理 接收新消息时 atBottomStateChange 会返回时时状态所以需要延时调用
  const messageReadSetStatus = useMemo(() => {
    return debounce((isAtBottom: boolean) => {
      setReadStatus(isAtBottom ? "single" : "batch")
    }, 1000)
  }, [])

  // 递归获取消息列表新一条消息，不包含撤回，通知  循环总数小于10
  function getFirstMessage(index = 2, cycleTotal = 0): Message | undefined {
    // "NOTIFICATION" "RECALL" 失败的消息 发送中的文件类消息
    const firstMessage = currentFormatMessages[currentFormatMessages.length - index]

    if (firstMessage) {
      const messagesQueue = String(firstMessage.id).includes(`${String(firstMessage.conversationId)}-queue`)

      if (
        firstMessage.type !== MessageType.NOTIFICATION &&
        firstMessage.type !== MessageType.RECALL &&
        !firstMessage.messageFailed &&
        !messagesQueue
      ) {
        return firstMessage
      }

      return getFirstMessage(index + 1, cycleTotal + 1)
    }

    return undefined
  }

  // TODO: 未来在考虑
  // const scrollSeekConfig = {
  //   enter: (velocity) => Math.abs(velocity) > 100,
  //   exit: (velocity) => Math.abs(velocity) < 10,
  // }

  // 列表数据变化时触发
  const messageListFollowOutput = useCallback(
    (isAtBottom: boolean) => {
      // 用户主动发送消息，强制滚动到底部
      if (!isAtBottom && isToBottom) {
        wasAtBottomRef.current = true

        return "smooth"
      }

      // 如果当前在底部，立即更新 ref 并返回 smooth
      if (isAtBottom) {
        wasAtBottomRef.current = true

        return "smooth"
      }

      // 如果上一次在底部，仍然返回 smooth（容错 Virtuoso 的短暂误判）
      if (wasAtBottomRef.current) {
        return "smooth"
      }

      // 用户主动向上滚动查看历史消息，不跟随新消息
      return false
    },
    [isToBottom],
  )

  // 消息列表滚动到顶部
  const scrollToTopStateChange = (atTop: boolean) => {
    // 如果滚动到顶部（atTop 为真）
    if (!atTop || isLoading || !isScrollBottom) return

    if (!locationMessage) {
      getNextPageMessage()
    } else {
      isInitLocation && loadPrevPageMessage(String(currentFormatMessages[0].ackMsgId))
    }

    // console.log("跳转-开始记录", currentFormatMessages.length, isLoading)
    setRecordPreviousMessages({ index: currentFormatMessages.length, isLocation: true })
  }

  // 消息列表滚动到底部
  const scrollToBottomStateChange = useCallback(
    (atBottom: boolean) => {
      // 设置已读
      messageReadSetStatus(atBottom)

      // 清除之前的定时器
      if (atBottomTimeoutRef.current) {
        clearTimeout(atBottomTimeoutRef.current)
        atBottomTimeoutRef.current = null
      }

      if (atBottom) {
        // 到达底部，立即更新
        wasAtBottomRef.current = true
        setIsScrollBottom(true)
        setIsToBottom(false)
      } else {
        // 离开底部，延迟 200ms 更新，避免误判
        atBottomTimeoutRef.current = setTimeout(() => {
          wasAtBottomRef.current = false
        }, 200)
      }

      if (!atBottom) return

      if (locationMessage && isScrollBottom && isInitLocation) {
        loadNextPageMessage(String(currentFormatMessages.at(-1)?.ackMsgId))
      }
    },
    [
      messageReadSetStatus,
      locationMessage,
      isScrollBottom,
      isInitLocation,
      loadNextPageMessage,
      currentFormatMessages,
      setIsToBottom,
    ],
  )

  // 组件卸载时清理定时器
  useEffect(() => {
    return () => {
      if (atBottomTimeoutRef.current) {
        clearTimeout(atBottomTimeoutRef.current)
      }
    }
  }, [])

  // 定位消息变化时，重置定位状态
  useEffect(() => {
    if (!locationMessage) {
      setIsScrollBottom(false)

      return
    }

    // 重置初始值
    setIsScrollBottom(true)
    setIsLocationBlink(false)
    setIsInitLocation(false)
  }, [locationMessage])

  // 定位消息位置
  useEffect(() => {
    if (!locationMessage || isInitLocation || !currentFormatMessages.length) return

    const locationIndex = currentFormatMessages.findIndex((message) => message.id === locationMessage.id)

    if (locationIndex === -1) return

    scrollToIndex(locationIndex, "end", "auto")
  }, [currentFormatMessages, isInitLocation, locationMessage])

  // 监听是否前往底部
  useEffect(() => {
    if (!locationMessage || !isToBottom) return

    const lastMessage = currentFormatMessages.at(-1)
    // 清除定位展示，以及会话消息
    updateLocationMessage()
    // 清空会话内状态树消息
    deleteStateConversationMessages(currentConversationId)

    if (lastMessage) {
      // 设置会话消息
      updateConversationMessage(currentConversationId, { [lastMessage.id]: lastMessage })
    }

    // getNextPageMessage("1" as unknown as number)
    // 更新第一页消息数据
    getFirstPageMessage()
  }, [currentConversationId, currentFormatMessages, isToBottom, locationMessage])

  const multipleSelectVisible = useMultipleSelectVisible()

  if (!currentFormatMessages.length) {
    return (
      <Grid
        sx={{
          width: "100%",
          height: "100%",
        }}
      />
    )
  }

  const domTop = 110

  return (
    <>
      {multipleSelectVisible && (
        <>
          <div
            style={{ width: "100%", background: "#ccc", position: "absolute", zIndex: 1, height: 1, top: domTop + 14 }}
          />
          <div
            style={{
              position: "absolute",
              background: "white",
              zIndex: 1,
              top: domTop,
              left: 50,
              padding: "2px 10px",
              borderRadius: 7,
              border: "1px solid #ccc",
              cursor: "pointer",
            }}
            onClick={selectAllMsgFromHere}
          >
            {t("选择以下消息")}
          </div>
        </>
      )}
      {!locationMessage ? (
        <Virtuoso
          id="virtuosoDom"
          key={currentConversationId}
          ref={messagesContainerRef}
          data={currentFormatMessages}
          initialTopMostItemIndex={initMessageListIndex}
          itemContent={getItemContent}
          atTopStateChange={scrollToTopStateChange}
          atBottomStateChange={scrollToBottomStateChange}
          followOutput={messageListFollowOutput}
          atBottomThreshold={250}
          increaseViewportBy={300}
        />
      ) : (
        <Virtuoso
          id="virtuosoDom"
          key={currentConversationId}
          ref={messagesContainerRef}
          data={currentFormatMessages}
          itemContent={getItemContent}
          atTopStateChange={scrollToTopStateChange}
          atBottomStateChange={scrollToBottomStateChange}
          followOutput={false}
        />
      )}
      {contextMenuNodes}
      {showRemoveMembersConfirmModal && removeId && (
        <GroupMemberClearModal users={[{ id: removeId } as User]} onCancel={closeModal} onConfirm={closeModal} />
      )}
      {!!mutedMemberItemId && (
        <GroupMutedModal onCancel={closeMutedMemberItem} groupId={targetId} fromUserId={mutedMemberItemId} />
      )}
      {!!deleteMsgMemberId?.targetId && (
        <ClearUserMessagesModal onCancel={closeDeleteMsgMemberItem} groupId={targetId} fromUser={deleteMsgMemberId} />
      )}
    </>
  )

  function selectAllMsgFromHere() {
    const allMsgDoms = document.getElementById("virtuosoDom")!.querySelectorAll("[data-index]") // 所有消息的真实dom
    const hereDom = [...allMsgDoms].find((e) => e.getBoundingClientRect().top > domTop + 8) // 查到符合需求的真实dom todo 110
    const idx = Number(hereDom?.getAttribute("data-index")) //dom的数据编号
    const allMsgFromHere = currentFormatMessages
      // 选中往后全部数据
      .slice(idx)
      // 过滤消息类型
      .filter((message) =>
        [
          "TEXT",
          "AT",
          "AT_TO_TEXT",
          "LOCATION",
          "SRICKERS",
          // "GAME_STICKERS", //石头剪刀布
          "IMAGE",
          "VOICE",
          "VIDEO",
          "FILE",
          // "FORWARD",
        ].includes(message.type),
      )
      // 过滤消息状态
      .filter((message) => {
        const status = (getMessageStatus(message.id, message.readStatus) ||
          Number(message.messageFailed) ||
          0) as number

        return ![
          MessageSendFailedReason.NetWorkFailure,
          MessageSendFailedReason.NotFriendFailure,
          MessageSendFailedReason.BlockListFailure,
          MessageSendFailedReason.AccountCancellationsFailure,
        ].includes(status)
      })
      // 过滤右键菜单
      .filter((message) => {
        const status = (getMessageStatus(message.id, message.readStatus) ||
          Number(message.messageFailed) ||
          0) as number

        const { isNumberType, isLessZero } = messageStatusTypeValidator(status)

        return isNumberType && !isLessZero
      })
      // 只取100条
      .slice(0, 100)

    resetSelectedMessages(allMsgFromHere as NormalMessage[])

    if (allMsgFromHere.length > 100) {
      flashToast(t("最多选择100条消息"))
    }
  }
}
