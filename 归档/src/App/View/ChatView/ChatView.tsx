import { useClickAway, useToggle, useUnmount } from "ahooks"
import { produce } from "immer"
import React, { useCallback, useContext, useEffect, useMemo, useRef, useState } from "react"
import { useTranslation } from "react-i18next"
import { useSelector } from "react-redux"
import { useNavigate, useParams } from "react-router"

import { PaymentNotice } from "~/App/View/ChatView/components/PaymentNotice"
import { NetworkTip } from "~/App/View/NetworkTip"
import Receiver from "~/command/chatTool/Receiver"
import VoiceCallCommand from "~/command/chatTool/VoiceCallCommand"
import Command from "~/command/Command"
import {
  Button,
  ClearTimeButton,
  ConfirmationModal,
  IconButton,
  IMessageTextAreaRef,
  MessageTextArea,
  MutedTextArea,
} from "~/components"
import { ReactComponent as AudioIcon } from "~/components/assets/icon-audio.svg"
import { MessageRefType } from "~/components/MessageTextArea/util"
import { DEFAULT_FRIEND_ID } from "~/constant"
import { GroupMuted, User } from "~/entities"
import {
  useConversationByRouteParams,
  useCurrentUser,
  useFlashToast,
  useGetGroupById,
  useGetUserById,
  useIsBlockListFriend,
  useMultipleSelectVisible,
  useSendMessage,
  useStopPropagation,
  useSwitchConversation,
  useUpdateMultipleSelectVisible,
} from "~/hooks"
import { useMediaChatConfig } from "~/hooks/useZeGo"
import {
  AtMessageObject,
  CallMode,
  CallRole,
  CONVERSATION_TYPE,
  GroupCallDiscardReason,
  GroupCallStage,
  NetCallStatus,
  PhoneCallState,
  TextMessageObject,
} from "~/proto"
import { AtMemberProvider } from "~/Provider/AtMemberProvider"
import { ConversationContext } from "~/Provider/ConversationProvider"
import { ZeGoContext } from "~/Provider/ZegoProvider"
import { phone } from "~/services"
import { DialogType } from "~/services/java/biz-sdk/DialogServie"
import { CallType, ChatType } from "~/services/java/biz-sdk/ZeGoService"
import { callCreate } from "~/services/java/zeGo"
import { session } from "~/session"
import {
  conversationModule,
  getQuotedIdByConversationsId,
  popupModule,
  setConversationQuotedId,
  setNewSendFileConfirmationModal,
  setSendFileConfirmationModalConversationId,
  setTipsWindownModal,
} from "~/StateManager"
import {
  groupCallSlice,
  phoneCallSlice,
  RootState,
  setCallId,
  setCallStatus,
  setCallType,
  setChatType,
  setReceiveUserInfo,
  setRole,
  setRoomId,
  setShowCallDialog,
  setToken,
  useAppDispatch,
} from "~/store"
import { Grid } from "~/system"
import { convertHEICtoPNG, EntityId } from "~/utils"
import { isShowErrorMessage } from "~/utils/service"
import { useCurrentRoleConfigById } from "~/websocket/hooks/useCurrentUserRoleConfig"

import { ReactComponent as MoreIcon } from "../assets/icon-more.svg"
import BalanceAlert from "../BalanceAlert"
import { ChatSideBar } from "../ChatSideBar/ChatSideBar"
import { ChatTitle } from "../ChatTitle/ChatTitle"
import { GroupAnnouncement } from "../GroupAnnouncement"
import { GroupDisbanded } from "../GroupDisbanded"
import { GroupSendingAssistant } from "../GroupSendingAssistant/GroupSendingAssistant"
import { MultipleSelectBottomBar } from "../MultipleSelectBottomBar/MultipleSelectBottomBar"
import { TranslationConfigWrap } from "../TranslationConfigWrap"

import { MessageList } from "./MessageList"

export const ChatView: React.FC = () => {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const routeParams = useParams()
  const dispatch = useAppDispatch()
  const flashToast = useFlashToast()
  const { setGroupMap } = useContext(ConversationContext)
  const { setReceiveUserStatusMap } = useContext(ZeGoContext)
  const [isToBottom, setIsToBottom] = useState(false)
  const { roleConfig: groupHairAssistant } = useCurrentRoleConfigById("groupHairAssistant")
  const currentConversation = useConversationByRouteParams()
  const targetId = currentConversation?.targetId
  const { isZeGoMediaChat, isLiveKitMediaChat } = useMediaChatConfig()

  // 音视频
  // const detailedGroupMemberRecord = useDetailedGroupMemberRecord(currentConversation?.targetId)
  // const currentUserMember = detailedGroupMemberRecord[session.userId]
  const currentUser = useCurrentUser()
  const multipleSelectVisible = useMultipleSelectVisible()
  const updateMultipleSelectVisible = useUpdateMultipleSelectVisible()
  // 音视频
  // const memberList = useMemo(
  //   () =>
  //     Array.from(
  //       Object.values(detailedGroupMemberRecord).filter((member) => member.id !== session.userId) as unknown as User[],
  //     ),
  //   [detailedGroupMemberRecord],
  // )
  const groupEditable = false
  const scrollBottomTimerRef = useRef(0)
  // const getUser = useGetUser()
  // const targetUser = getUserById(currentConversation?.targetId as EntityId)
  const targetUser = useGetUserById(targetId)
  const onlineStatus = targetUser?.onlineStatus
  const isBlockListFriend = useIsBlockListFriend()
  const { isPlatformMobile } = useSelector((state: RootState) => state.app)

  // 移除引用
  const onRemoveReferencedMessage = useCallback(() => {
    if (!currentConversation) return

    conversationModule.dispatch(setConversationQuotedId(currentConversation.id, undefined))
  }, [currentConversation])

  // 设置消息内容
  const messageRef = useRef<MessageRefType>({
    isAt: false,
    content: "",
    atRecord: {},
  })
  const onSendMessageTextAreaChange = useCallback((params: Partial<MessageRefType>) => {
    messageRef.current = {
      ...messageRef.current,
      ...params,
    }
  }, [])

  // 发送消息
  const sendMessage = useSendMessage()
  const onSendMessage = useCallback(() => {
    if (!currentConversation) {
      return
    }

    const { content, isAt, atRecord } = messageRef.current

    //  reference 引用消息后输入为空，不能发送
    if (content.trim().length <= 0) {
      return
    }

    // TODO：发消息时不在判断对方是否在黑名单，判断发送消息时对方是否在用户的黑名单中且存储在消息队列中
    // const blockListOnTime = isBlockListFriend(currentConversation.targetId)
    //
    let messageObj: TextMessageObject | AtMessageObject = {
      type: "TEXT",
      body: { content },
    }

    if (isAt) {
      let atContent = content
      Object.entries(atRecord).forEach(([uId, uNick]) => {
        atContent = atContent.replaceAll(`@${uNick}`, `\v${uId}\v`)
      })
      messageObj = {
        type: "AT",
        body: {
          atRecord,
          content: atContent,
        },
      }
    }

    const quotedId = getQuotedIdByConversationsId(currentConversation.id)
    const timer = setTimeout(() => {
      messageRef.current && sendMessage(currentConversation.type, currentConversation.targetId, messageObj, quotedId)
      setIsToBottom(true)
      onRemoveReferencedMessage()
    }, 100)

    return () => clearTimeout(timer)
  }, [currentConversation, isBlockListFriend, sendMessage, onRemoveReferencedMessage])

  // 切换会话后：关闭侧边栏、收消息列表拉到底部、并取消设置引用
  const [showChatSideBar, { toggle: toggleChatSideBar, setLeft: closeChatSideBar }] = useToggle(false) // 快速打开侧边栏
  const [showGroupMembersListSideBar, { setLeft: closeGroupMembersListSideBar }] = useToggle(false)
  const [visibleOfGroupSendingSidebar, { set: setVisibleOfAddGroupSendingSidebar, setLeft: closeGroupSendingSideBar }] =
    useToggle(false)

  // 标记会话为已读
  // const handleClearConversationUnRead = async (conversation: Conversation) => {
  //   if (!conversation.unreadCount || !conversation.latestMessageId) return
  //
  //   try {
  //     const message = await getMessageByIdDB(conversation.latestMessageId, conversation.id)
  //
  //     if (!message || !message.ackMsgId) return
  //
  //     const readTagParams = {
  //       dialogType: conversation.dialogType,
  //       peerUid: String(conversation.targetId),
  //       readTag: 0,
  //       latestSMsgId: String(message.ackMsgId),
  //     }
  //     // 记录清除未读任务
  //     const res = await upsertOneQueueTask({ taskType: TaskTypeEnum.ConversationReadTag, taskParams: readTagParams })
  //
  //     if (!res) return
  //
  //     // 清除未读数
  //     setDialogReadTag(readTagParams).then(() => deleteDBQueueTask({ id: res.data.id }))
  //   } catch (error) {
  //     console.log(error)
  //   }
  // }

  useEffect(() => {
    setIsToBottom(false)

    // if (currentConversation) {
    // 更新本地未读
    // updateConversationDB(currentConversation.id, { unreadCount: 0 })
    // 记录清除时间
    // upsertOneConversationRead({
    //   id: String(currentConversation.id),
    //   clearUnReadTime: currentConversation.latestMessageTimestamp || 0,
    // })
    // 短连接清除未读数
    // handleClearConversationUnRead(currentConversation)
    // }
  }, [targetId])

  useEffect(() => {
    closeChatSideBar()
    closeGroupMembersListSideBar()
    updateMultipleSelectVisible(false)
  }, [currentConversation?.id, closeChatSideBar, closeGroupMembersListSideBar])

  // 点击发送文件按钮回调
  const onFolderClick = useCallback(() => {
    if (!currentConversation) {
      return
    }

    popupModule.dispatch(setSendFileConfirmationModalConversationId(currentConversation.id))
  }, [currentConversation])

  // 点击更多按钮时开关侧边栏
  const onMoreClick = useCallback(
    () =>
      requestAnimationFrame(() => {
        showChatSideBar ? closeChatSideBar() : toggleChatSideBar()
      }),
    [closeChatSideBar, showChatSideBar, toggleChatSideBar],
  )

  // 从群组信息中更新当前禁言状态，单聊总为 false
  const group = useGetGroupById(currentConversation?.targetId)
  const mutedTime = useMemo(() => {
    if (currentConversation?.type !== CONVERSATION_TYPE.GROUP || !group || !group.memberCount) {
      return null
    }

    const { remainingTime, groupMuted, currentUserRole } = group

    if (currentUserRole === "OWNER") return null

    // 管理员禁言只受单独禁言控制
    if (currentUserRole === "ADMIN") {
      if (remainingTime) return remainingTime

      return null
    }

    // 普通成员禁言受单独/全部禁言控制
    return groupMuted ? GroupMuted.MUTE_ALL_MEMBERS : remainingTime
  }, [group, targetId])

  // 拉取当前群所有成员信息
  // const rawGetGroupMembers = useGetAllGroupMembers(currentConversation?.targetId)
  // const groupMembers = useMemo(() => {
  //   if (currentConversation && rawGetGroupMembers) {
  //     return {
  //       currentUserMember: Object.values(rawGetGroupMembers).find((member) => member.id === session.userId),
  //       members: Object.values(rawGetGroupMembers),
  //     }
  //   }
  // }, [currentConversation, rawGetGroupMembers])

  const [showGroupAnnouncement, { setLeft: closeGroupAnnouncement, setRight: openGroupAnnouncement }] = useToggle(false)
  const publisherUserId = group?.announcement?.publisherUserId
  const user = useGetUserById(publisherUserId)
  const announcementPublisherInfo = useMemo(() => group && publisherUserId && user, [user, group])
  const isGroupType = currentConversation?.type === CONVERSATION_TYPE.GROUP

  useEffect(() => {
    const announcement = group?.announcement

    if (isGroupType && announcementPublisherInfo && announcement?.content && !announcement.isRead) {
      openGroupAnnouncement()
    } else {
      closeGroupAnnouncement()
    }
  }, [announcementPublisherInfo, group, openGroupAnnouncement, closeGroupAnnouncement, isGroupType])

  // 展示群组已解散提示弹窗
  const [
    showDisbandedFromGroupModal,
    { setLeft: closeDisbandedFromGroupModal, setRight: openDisbandedFromGroupModal },
  ] = useToggle(false)
  useEffect(() => {
    group?.disbandedFromGroup && openDisbandedFromGroupModal()
  }, [group, openDisbandedFromGroupModal])

  const switchConversation = useSwitchConversation()

  const onDisbandedFromGroupModalConfirm = useCallback(async () => {
    await switchConversation(undefined)
    group &&
      setGroupMap?.((prev) =>
        produce(prev, (draft) => {
          delete draft[group.id]
        }),
      )
    closeDisbandedFromGroupModal()
  }, [switchConversation, group, dispatch, closeDisbandedFromGroupModal])

  const isGroupBand = group?.status === "BANNED" && isGroupType

  useEffect(() => {
    popupModule.dispatch(setTipsWindownModal(group?.status))
  }, [group])

  // 展示群管理移除群成员提示弹窗
  const [showRemovedFromGroupModal, { setLeft: closeRemovedFromGroupModal, setRight: openRemovedFromGroupModal }] =
    useToggle(false)

  useEffect(() => {
    group?.removedFromGroup ? openRemovedFromGroupModal() : closeRemovedFromGroupModal()
  }, [group, openRemovedFromGroupModal, closeRemovedFromGroupModal])

  const onRemovedFromGroupModalConfirm = useCallback(async () => {
    await switchConversation(undefined)
    group &&
      setGroupMap?.((prev) =>
        produce(prev, (draft) => {
          delete draft[group.id]
        }),
      )
    closeRemovedFromGroupModal()
  }, [switchConversation, group, setGroupMap, closeRemovedFromGroupModal])

  useUnmount(() => {
    clearTimeout(scrollBottomTimerRef.current)
  })

  // 确认音频邀请
  const handleConfirmAudioInvitation = async (users: User[]) => {
    if (users.length > 9) {
      flashToast("通话人数超过上限")

      return
    }

    if (isZeGoMediaChat) {
      await onGroupCallClickByZego(users, CallType.Voice)
    } else if (isLiveKitMediaChat) {
      await onGroupCallClick(users, CallMode.audio)
    }

    setShowInviteGroupVoiceCallModal(false)
  }

  // 确认视频邀请
  const handleConfirmVideoInvitation = async (users: User[]) => {
    if (users.length > 9) {
      flashToast("通话人数超过上限")

      return
    }

    if (isZeGoMediaChat) {
      await onGroupCallClickByZego(users, CallType.Video)
    } else if (isLiveKitMediaChat) {
      await onGroupCallClick(users, CallMode.video)
    }

    setShowInviteGroupVideoCallModal(false)
  }

  // 发起音频通话邀请
  const handleGenerateAudioInvitation = () => {
    const isSingleChat = currentConversation?.type === CONVERSATION_TYPE.FRIEND

    if (group?.isNetCall && !isSingleChat && !groupEditable) {
      flashToast(t("该群已关闭音视频功能"))

      return
    }

    if (isZeGoMediaChat) {
      isSingleChat ? onZeGoPhoneCallClick(CallType.Voice) : setShowInviteGroupVoiceCallModal(true)
    } else if (isLiveKitMediaChat) {
      isSingleChat ? onPhoneCallClick(CallMode.audio) : setShowInviteGroupVoiceCallModal(true)
    }
  }

  // 发起视频通话邀请
  const handleGenerateVideoInvitation = () => {
    const isSingleChat = currentConversation?.type === CONVERSATION_TYPE.FRIEND

    if (group?.isNetCall && !isSingleChat && !groupEditable) {
      flashToast(t("该群已关闭音视频功能"))

      return
    }

    if (isZeGoMediaChat) {
      isSingleChat ? onZeGoPhoneCallClick(CallType.Video) : setShowInviteGroupVideoCallModal(true)
    } else if (isLiveKitMediaChat) {
      isSingleChat ? onPhoneCallClick(CallMode.video) : setShowInviteGroupVideoCallModal(true)
    }
  }

  // 发起单聊音视频按钮点击(livekit)
  const onPhoneCallClick = useCallback(
    async (mode: CallMode) => {
      if (!targetUser?.id) {
        return
      }

      try {
        const responseCall = await phone.requestCall(targetUser.id, mode)

        if (!onlineStatus) {
          dispatch(phoneCallSlice.actions.setRole(CallRole.initiator))
          dispatch(phoneCallSlice.actions.setMode(mode))
          dispatch(phoneCallSlice.actions.setHash(responseCall.hash))
          dispatch(phoneCallSlice.actions.setFriendUserId(targetUser.id))
          dispatch(phoneCallSlice.actions.setShowCallDialog(true))
          dispatch(phoneCallSlice.actions.setCallState(PhoneCallState.waiting))
        }
      } catch (error: any) {
        if (isShowErrorMessage(error)) {
          flashToast(error.message)
        }

        throw error
      }
    },
    [flashToast, onlineStatus, targetUser?.id],
  )

  // 即构发起单聊音视频
  const onZeGoPhoneCallClick = async (callType: CallType) => {
    if (!targetUser?.id) {
      return
    }

    try {
      const params = {
        callType,
        chatType: ChatType.SINGLE_CHAT,
        friendIds: [targetUser.id],
      }
      const { callId, timeOut, token, roomId, receiveUserInfo } = await callCreate(params)
      dispatch(setToken(token))
      dispatch(setRoomId(roomId))
      dispatch(setCallId(callId))
      setReceiveUserStatusMap?.((prev) => {
        return produce(prev, (draft) => {
          draft[session.userId] = NetCallStatus.ACCEPT
        })
      })
      dispatch(setReceiveUserInfo(receiveUserInfo))
      dispatch(setShowCallDialog(true))
      dispatch(setChatType(ChatType.SINGLE_CHAT))
      dispatch(setCallStatus(NetCallStatus.WAITING_TO_CONNECT))
      dispatch(setRole(CallRole.initiator))
      dispatch(setCallType(callType === CallType.Voice ? 1 : 2))
    } catch (error: any) {
      if (isShowErrorMessage(error)) {
        flashToast(error.message)
      }

      throw error
    }
  }

  const [showInviteGroupVoiceCallModal, setShowInviteGroupVoiceCallModal] = useState(false)
  const [showInviteGroupVideoCallModal, setShowInviteGroupVideoCallModal] = useState(false)

  // 发起群聊音视频按钮点击
  const onGroupCallClick = useCallback(
    async (users: User[], mode: CallMode) => {
      if (!group?.id) {
        return
      }

      try {
        const chatCall = await phone.groupGetChatCall(group.id)

        if (chatCall) {
          await phone.groupDiscard(chatCall.hash, GroupCallDiscardReason.normal)
        }

        const userIds = users.map(({ id }) => id)
        const { connection, hash, participants } = await phone.groupRequest(group.id, userIds, mode)

        dispatch(groupCallSlice.actions.setInitiatorId(session.userId))
        dispatch(groupCallSlice.actions.setMode(mode))
        dispatch(groupCallSlice.actions.setHash(hash))
        dispatch(groupCallSlice.actions.setStage(GroupCallStage.calling))
        dispatch(groupCallSlice.actions.setParticipants(participants))
        dispatch(groupCallSlice.actions.setRole(CallRole.initiator))
        dispatch(groupCallSlice.actions.setConnection(connection))
        dispatch(groupCallSlice.actions.setShowCallDialog(true))
      } catch (error: any) {
        if (isShowErrorMessage(error)) {
          flashToast(error.message)
        }

        throw error
      }
    },
    [dispatch, flashToast, group?.id],
  )

  // 发起群聊音视频按钮点击
  const onGroupCallClickByZego = useCallback(
    async (users: User[], callType: CallType) => {
      if (!group?.id) {
        return
      }

      try {
        const userIds = users.map(({ id }) => id)

        const params = {
          callType,
          chatType: ChatType.GROUP_CHAT,
          friendIds: userIds,
          groupId: group.id,
        }
        const { callId, timeOut, token, roomId, receiveUserInfo } = await callCreate(params)
        dispatch(setToken(token))
        dispatch(setRoomId(roomId))
        dispatch(setCallId(callId))
        setReceiveUserStatusMap?.((prev) => {
          return produce(prev, (draft) => {
            draft[session.userId] = NetCallStatus.ACCEPT
          })
        })
        currentUser &&
          dispatch(
            setReceiveUserInfo([
              ...receiveUserInfo,
              {
                avatar: currentUser.avatar,
                nickname: currentUser.nickname,
                userUid: `${currentUser.id}`,
              },
            ]),
          )
        dispatch(setShowCallDialog(true))
        dispatch(setChatType(ChatType.GROUP_CHAT))
        dispatch(setCallStatus(NetCallStatus.WAITING_TO_CONNECT))
        dispatch(setRole(CallRole.initiator))
        dispatch(setCallType(callType === CallType.Voice ? 1 : 2))
      } catch (error: any) {
        if (isShowErrorMessage(error)) {
          flashToast(error.message)
        }

        throw error
      }
    },
    [dispatch, flashToast, group?.id, setReceiveUserStatusMap],
  )

  // 群发助手
  const isGroupSendingAssistant = useMemo(() => {
    return currentConversation?.dialogType === DialogType.GROUP_SENDING_ASSISTANT
  }, [currentConversation])

  const setVisibleOfAddGroupSendingSidebarWithoutSP = useStopPropagation((e, flag) => {
    setVisibleOfAddGroupSendingSidebar(flag)
  })

  const chatViewContainerRef = useRef<HTMLDivElement>(null)

  /**
   * 处理拖放事件，当文件被拖放到 div 上时触发。
   * @param {React.DragEvent<HTMLDivElement>} event - 拖放事件。
   */
  const onDrop = useCallback((event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault()

    const file = event.dataTransfer.files[0]

    if (!file) return

    convertHEICtoPNG(file).then((result) => {
      // const adjusted = renameApkIpaIfNeeded(result)
      popupModule.dispatch(setNewSendFileConfirmationModal(result))
    })
  }, [])

  /**
   * 处理拖放悬停事件，允许将文件拖放到 div 上。
   * @param {React.DragEvent<HTMLDivElement>} event - 拖放事件。
   */
  const onDragOver = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault()
  }

  /**
   * 处理粘贴事件，当内容粘贴到 div 中时触发。
   * @param {React.ClipboardEvent<HTMLDivElement>} event - 粘贴事件。
   *
   * @returns {boolean} 事件是否已处理。
   */
  const onPaste = async (event: React.ClipboardEvent<HTMLDivElement>) => {
    const clipboard = event.clipboardData
    const clipboardItems = Array.from(clipboard.items)
    for (const item of clipboardItems) {
      if (!item) {
        return false
      }

      if (item.type.match("text")) {
        navigator.clipboard.readText()

        return true
      }

      if (item.type.match("image")) {
        event.preventDefault()

        const pastedFile = item.getAsFile()
        pastedFile && popupModule.dispatch(setNewSendFileConfirmationModal(pastedFile))

        return true
      }
    }

    return false
  }

  const handleCreateNewGroupSending = (e: React.MouseEvent) => {
    if (isPlatformMobile) {
      if (routeParams.id) {
        navigate(`/conversation/create-group-message?id=${currentConversation?.id || ""}`)
      } else {
        navigate("/conversation/create-group-message")
      }
    } else {
      setVisibleOfAddGroupSendingSidebarWithoutSP(e, true)
    }
  }

  /**
   * 不局限于语音、视频按钮，其他操作也可以用命令模式，公用这个命令接收器
   */
  const receiver = useRef(new Receiver())
  const handleCommand = useCallback((command: Command) => {
    receiver.current.addCommand(command)
    receiver.current.executeAll()
  }, [])

  /**
   * 可提取出按钮配置到其他文件或者到服务端，可定死或者根据场景、服务端数据等实现插拔和组合
   * 只用实现对应的命令逻辑，在这块设计有变化时，可以不用修改ChatView和Button组件
   */
  const btnConfigs = useMemo(() => {
    return [
      {
        iconNode: <AudioIcon />,
        command: new VoiceCallCommand(),
        onCommand: handleCommand,
      },
    ]
  }, [handleCommand])

  // 消息输入框组件ref
  const messageTextAreaRef = useRef<IMessageTextAreaRef>(null)

  const messageBottom = useMemo(() => {
    if (!currentConversation || currentConversation.targetId === DEFAULT_FRIEND_ID.SYSTEM_ANOUNCEMENT)
      return <Grid px={20} pb={20} />

    if (multipleSelectVisible) {
      return <MultipleSelectBottomBar />
    }

    if (mutedTime) {
      return (
        <Grid px={20} pb={20}>
          <MutedTextArea mutedTime={mutedTime} groupId={currentConversation.targetId} />
        </Grid>
      )
    }

    if (!isGroupBand && currentConversation) {
      return (
        <Grid px={20} pb={20}>
          <MessageTextArea
            ref={messageTextAreaRef}
            currentConversation={currentConversation}
            onRemoveReference={onRemoveReferencedMessage}
            onChange={onSendMessageTextAreaChange}
            onFolderClick={onFolderClick}
            onSend={onSendMessage}
          />
        </Grid>
      )
    } else {
      return (
        <Grid px={20} pb={20}>
          <Grid
            container
            alignItems="center"
            justifyContent="center"
            color="#fff"
            bgcolor="disabled.background"
            typography="sendMessageTextArea"
            p={14}
            border={1}
            borderColor="sendMessageTextArea.border"
            borderRadius={10}
          >
            {t("群封禁提示弹窗描述")}
          </Grid>
        </Grid>
      )
    }
  }, [
    currentConversation?.id,
    groupEditable,
    multipleSelectVisible,
    mutedTime,
    isGroupBand,
    onFolderClick,
    onRemoveReferencedMessage,
    onSendMessage,
    onSendMessageTextAreaChange,
  ])

  const chatSideBarRef = useRef<HTMLDivElement>(null)
  useClickAway(closeChatSideBar, chatSideBarRef)

  // 在输入框中添加AT信息
  function onClickAtMember(id: EntityId) {
    messageTextAreaRef.current?.selectATMember(id, true)
  }

  // 是否支付通知
  const isPaymentNotice = useMemo(() => {
    // 独立打包不显示支付通知
    return session.isShowWallet && currentConversation?.dialogType === DialogType.PAYMENT_NOTICE
  }, [currentConversation])

  if (!currentConversation) {
    return null
  }

  return (
    <AtMemberProvider>
      <Grid
        id="chat_view"
        container
        className="test"
        flexGrow={1}
        flexWrap="unset"
        height="100%"
        width="100%"
        sx={{ position: "relative" }}
      >
        {isGroupBand && (
          <Grid
            style={{
              position: "absolute",
              width: "100%",
              height: "100%",
              backgroundColor: "rgba(0, 0, 0, 0.3)",
              zIndex: 101,
            }}
          />
        )}

        {/* LIST */}
        {isPlatformMobile && showChatSideBar ? null : (
          <Grid
            ref={chatViewContainerRef}
            className="friend-chat-view"
            container
            flexDirection="column"
            flexWrap="nowrap"
            height="100%"
            width="100%"
            color="common.foreground"
            bgcolor="friendChatView.background"
            onDrop={onDrop}
            onDragOver={onDragOver}
            onPaste={onPaste}
          >
            <Grid
              container
              flexWrap="nowrap"
              flexShrink={0}
              alignItems="center"
              justifyContent="space-between"
              // bgcolor={"white"}
              bgcolor={"friendChatView.background"}
              // minHeight={68}
              typography="friendChatViewTitle"
              borderBottom={1}
              borderColor="friendChatView.border"
            >
              <ChatTitle conversation={currentConversation}>
                <Grid container flexShrink={0} justifyContent="flex-end" gap={10}>
                  {![
                    DEFAULT_FRIEND_ID.SYSTEM_ANOUNCEMENT,
                    DEFAULT_FRIEND_ID.MASS_MAILING_ASSISTANT,
                    DEFAULT_FRIEND_ID.FILE_ASSISTANT,
                    DEFAULT_FRIEND_ID.PAYMENT_NOTICE,
                  ].includes(String(targetId)) && (
                    <>
                      <ClearTimeButton currentConversation={currentConversation} group={group} />
                      <IconButton iconNode={<MoreIcon />} onClick={onMoreClick} />
                    </>
                  )}
                  {isGroupSendingAssistant && Boolean(groupHairAssistant?.configValue) && (
                    <>
                      <Button color="PRIMARY" onClick={handleCreateNewGroupSending} sx={{ zIndex: 1 }}>
                        + {t("新建群发")}
                      </Button>
                    </>
                  )}
                </Grid>
              </ChatTitle>
            </Grid>
            {/* 设置自定义链接*/}
            <Grid id="linksBox" sx={{ position: "relative" }} />
            {/* 支付通知 */}
            {isPaymentNotice && <PaymentNotice currentConversation={currentConversation} />}
            {/* 群发助手 */}
            {isGroupSendingAssistant && (
              <GroupSendingAssistant
                closeGroupSendingSideBar={closeGroupSendingSideBar}
                visibleOfGroupSendingSidebar={visibleOfGroupSendingSidebar}
                setVisibleOfAddGroupSendingSidebar={setVisibleOfAddGroupSendingSidebarWithoutSP}
              />
            )}
            {/* 会话详情 */}
            {!isPaymentNotice && !isGroupSendingAssistant && (
              <Grid container flexDirection="column" flexWrap="nowrap" height="100%">
                <Grid position={"relative"}>
                  {/* 网络不可用提示 */}
                  {!multipleSelectVisible && <NetworkTip />}
                  {/*<GroupPhoneCallTip />*/}
                </Grid>
                {/* 群公告置顶 */}
                {!multipleSelectVisible &&
                  showGroupAnnouncement &&
                  group?.announcement &&
                  announcementPublisherInfo && (
                    <GroupAnnouncement
                      announcementPublisherInfo={announcementPublisherInfo}
                      closeGroupAnnouncement={closeGroupAnnouncement}
                      group={group}
                    />
                  )}
                {/* 翻译字符不足提示 */}
                {!multipleSelectVisible && <BalanceAlert currentConversationId={currentConversation.id} />}
                <MessageList
                  key={targetId}
                  currentConversationId={currentConversation.id}
                  isToBottom={isToBottom}
                  setIsToBottom={setIsToBottom}
                  selectedATMember={onClickAtMember}
                />

                {messageBottom}
              </Grid>
            )}
            {showDisbandedFromGroupModal && <GroupDisbanded onConfirm={onDisbandedFromGroupModalConfirm} />}
            {showRemovedFromGroupModal && (
              <ConfirmationModal title={t("移除群聊通知弹窗标题")} onConfirm={onRemovedFromGroupModalConfirm}>
                {t("群成员被管理员移除系统消息")}
              </ConfirmationModal>
            )}
          </Grid>
        )}

        {/* 处理逻辑：将群成员列表，群机器人列表组件都移到<ChatSideBar/>组件下，一方面逻辑比较清晰，另外也可避免重复渲染问题 */}
        {showChatSideBar && (
          <ChatSideBar
            closeChatSideBar={closeChatSideBar}
            groupId={group?.id}
            currentConversation={currentConversation}
          />
        )}

        <TranslationConfigWrap
          conversation={currentConversation}
          showAwaySideBar={showChatSideBar || showGroupMembersListSideBar}
        />
      </Grid>
    </AtMemberProvider>
  )
}
