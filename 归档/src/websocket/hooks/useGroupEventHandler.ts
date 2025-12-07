import { useCallback } from "react"

import { buildConversationId, Conversation, Message } from "~/entities"
import {
  useClearMsg,
  useCreateConversation,
  useCurrentConversation,
  useFetchGroup,
  useFetchGroups,
  useLeaveGroup,
  useSwitchConversation,
} from "~/hooks"
import { useLimits } from "~/hooks/useLimits"
import { removalMessage } from "~/hooks/useRemovalMessage"
import { CONVERSATION_TYPE, GroupEvent } from "~/proto"
import { updateGroupNoticeGroupInfo } from "~/services/java/groups"
import { session } from "~/session"
import {
  deleteMember,
  getConversationDBById,
  getGroupById,
  groupModule,
  messagesModule,
  saveConversation,
  updateConversationDB,
  updateGroup,
  updateGroupNotificationsUnReadCount,
  updateMembers,
  updateMessage,
} from "~/StateManager"
import { isMutedInGroup } from "~/thunks"
import { EntityId, generateId, onHandleAboutGroupMessageSwitch } from "~/utils"
import { setConversationLatestMessage } from "~/utils/conversations"

export const useGroupEventHandler = () => {
  const fetchGroup = useFetchGroup()
  const switchConversation = useSwitchConversation()
  const createConversation = useCreateConversation()
  // const setConversationLatestMessage = useSetConversationLatestMessage()
  const { leaveGroup } = useLeaveGroup()
  const currentConversation = useCurrentConversation()
  const fetchGroups = useFetchGroups()

  const limits = useLimits()

  const handleClearMsg = useClearMsg()

  const handleGroupEvent = useCallback(
    (groupEvent: GroupEvent) => {
      const { type, event, sendTime } = groupEvent
      // @ts-ignore
      const { groupId, isSilence } = event
      const id: EntityId = `NOTIFICATION-${generateId()}`
      const conversationId = buildConversationId(CONVERSATION_TYPE.GROUP, groupId)
      const group = getGroupById(groupId)
      const notificationMessage: Message = {
        id,
        targetId: groupId,
        conversationId,
        fromUserId: session.userId,
        timestamp: sendTime || new Date().getTime(),
        type: "NOTIFICATION",
        notification: true,
        body: {
          type: CONVERSATION_TYPE.GROUP,
          event: groupEvent,
        },
      }
      const messageBool = onHandleAboutGroupMessageSwitch(notificationMessage)

      switch (type) {
        case "GROUP_DEL_MSG":
          void (async () => {
            const targetConversation = await getConversationDBById(event.groupId)
            handleClearMsg(targetConversation)
          })()
          break
        // 忽略群组同步事件通知
        case "GROUP_SYNC":
        case "GROUP_EDIT_AVATAR":
          void (async () => {
            await fetchGroup(event.groupId)

            if (event.avatar) {
              updateConversationDB(conversationId, {
                avatar: event.avatar as string,
              })
            }
          })()

          break

        // 群邀请或群创建
        case "GROUP_INVITE":
          void (async () => {
            // 增量更新群列表
            await fetchGroups()
            // 更新群信息
            const group = await fetchGroup(event.gid)

            if (event.type === "create") {
              const conversation = createConversation({
                id: conversationId,
                dialogType: 1,
                avatar: event.gHeader,
                targetId: event.gid,
                type: CONVERSATION_TYPE.GROUP,
                latestMessageId: id,
                name: event.gName,
              }) as Conversation
              // 本地若是存在此会话，则不需要创建
              const conversationDB = await getConversationDBById(String(conversationId))

              if (!conversationDB) {
                saveConversation([conversation])
              }

              // 若群主为自己，允许跳转入新群
              if (event.toId === event.operatorId && !currentConversation) {
                switchConversation(conversation.id)
              }

              // 后台群通知权限关闭时，不显示
              if (group && group.groupInformStatus !== 1) return

              // 静默入群时，不显示
              if (isSilence) return

              if (messageBool) {
                notificationMessage.fromUserId = event.operatorId
                messagesModule.dispatch(
                  updateMessage({ conversationId, id: notificationMessage.id, properties: notificationMessage }),
                )
                setConversationLatestMessage(notificationMessage, false)
              }
            }
          })()

          break

        // 更新群公告
        case "GROUP_EDIT_ANNOUNCEMENT": {
          updateGroupNoticeGroupInfo(groupId)

          // 后台群通知权限关闭时，不显示
          if (group?.groupInformStatus !== 1) return

          messagesModule.dispatch(
            updateMessage({
              conversationId,
              id: notificationMessage.id,
              properties: notificationMessage,
            }),
          )
          setConversationLatestMessage(notificationMessage, false)
          break
        }

        // 删除群公告
        case "GROUP_DELETE_ANNOUNCEMENT": {
          updateGroupNoticeGroupInfo(groupId)

          // 后台群通知权限关闭时，不显示
          if (group?.groupInformStatus !== 1) return

          messagesModule.dispatch(
            updateMessage({
              conversationId,
              id: notificationMessage.id,
              properties: notificationMessage,
            }),
          )
          setConversationLatestMessage(notificationMessage, false)
          break
        }

        // 解散群组
        case "GROUP_DISSOLVE":
          void leaveGroup(groupId)
          // 解散群组后直接删除会话框，不必更新群内消息
          // messagesModule.dispatch(
          //   updateMessage({
          //     conversationId,
          //     id: notificationMessage.id,
          //     properties: notificationMessage,
          //   }),
          // )
          // setConversationLatestMessage(notificationMessage)

          break

        //  群管理移除群成员
        case "GROUP_REMOVE_MEMBER":
          // 需求改为当前用户被移除群聊后，直接删除该对话，无需再更新会话
          void (async () => {
            // 当前用户
            event.memberId === session.userId && leaveGroup(groupId)
            groupModule.dispatch(deleteMember(groupId, [event.memberId]))
            removalMessage({
              conversationId,
              memberId: event.memberId,
              msgDel: event.msgDel,
            })

            if (session.userId !== event.memberId) {
              // 其他用户收到通知，更新群人数
              if (group) {
                groupModule.dispatch(
                  updateGroup(groupId, {
                    memberCount: group.memberCount - 1,
                  }),
                )
              }

              if (event.msgDel) {
                const targetConversation = await getConversationDBById(conversationId)
                updateConversationDB(conversationId, {
                  ...targetConversation,
                  unreadCount: 0,
                  latestMessageId: undefined,
                })
              }

              // 后台群通知权限关闭时，不显示
              if (group?.groupInformStatus !== 1) return

              if (messageBool) {
                messagesModule.dispatch(
                  updateMessage({ conversationId, id: notificationMessage.id, properties: notificationMessage }),
                )
                setConversationLatestMessage(notificationMessage, false)
              }
            }
          })()

          break
        // 用户主动退出群聊
        // 这是有意的 fallthrough
        // eslint-disable-next-line no-fallthrough
        case "GROUP_LEAVE":
          event.memberId === session.userId && leaveGroup(groupId)
          // 删除群成员
          groupModule.dispatch(deleteMember(groupId, [event.memberId]))

          // 用户主动退出不会自动更新群人数，需要手动触发
          if (group) {
            groupModule.dispatch(
              updateGroup(groupId, {
                memberCount: group.memberCount - 1,
              }),
            )
          }

          // 后台群通知权限关闭时，不显示
          if (group?.groupInformStatus !== 1) return

          if (messageBool) {
            messagesModule.dispatch(
              updateMessage({
                conversationId,
                id: notificationMessage.id,
                properties: notificationMessage,
              }),
            )

            setConversationLatestMessage(notificationMessage, false)
          }

          break

        // 群组封禁或解封
        case "GROUP_BANNED":
          groupModule.dispatch(updateGroup(groupId, { status: event.status }))
          break

        // 更新群通知
        case "GROUP_NOTIFICATIONS_UNREAD_MESSAGE":
          groupModule.dispatch(updateGroupNotificationsUnReadCount({ ...event }))
          break

        // 设置\取消管理员
        case "GROUP_EDIT_OPERATORS":
          groupModule.dispatch(
            updateMembers(groupId, {
              memberIds: event.memberIds,
              properties: { role: event.added ? "ADMIN" : "MEMBER" },
            }),
          )

          event.memberIds.includes(session.userId) &&
            groupModule.dispatch(
              updateGroup(groupId, {
                currentUserRole: event.added ? "ADMIN" : "MEMBER",
              }),
            )

          // 后台群通知权限关闭时，不显示
          if (group?.groupInformStatus !== 1) return

          if (messageBool) {
            messagesModule.dispatch(
              updateMessage({
                conversationId,
                id: notificationMessage.id,
                properties: notificationMessage,
              }),
            )
            setConversationLatestMessage(notificationMessage, false)
          }

          break

        // 转让群主
        case "GROUP_TRANSFER_OWNER":
          groupModule.dispatch(
            updateMembers(groupId, {
              memberIds: event.memberId,
              properties: { role: "OWNER" },
              operatorId: event.operatorId,
            }),
          )

          groupModule.dispatch(
            updateGroup(groupId, {
              currentUserRole: event.memberId === session.userId ? "OWNER" : "MEMBER",
            }),
          )

          // 后台群通知权限关闭时，不显示
          if (group?.groupInformStatus !== 1) return

          if (messageBool) {
            messagesModule.dispatch(
              updateMessage({
                conversationId,
                id: notificationMessage.id,
                properties: notificationMessage,
              }),
            )
            setConversationLatestMessage(notificationMessage, false)
          }

          break
        // 设置定时删除时间
        case "GROUP_MESSAGE_CLEAR_TIME":
          // 后台群通知权限关闭时，不显示
          if (group?.groupInformStatus !== 1) return

          messagesModule.dispatch(
            updateMessage({
              conversationId,
              id: notificationMessage.id,
              properties: notificationMessage,
            }),
          )

          break

        // 对某个群成员禁言
        case "GROUP_MUTE_MEMBER":
          groupModule.dispatch(
            updateMembers(groupId, {
              memberIds: event.memberId,
              properties: { muted: event.muted, duration: event.duration },
            }),
          )

          session.userId === event.memberId &&
            void (async () => {
              const { remainingTime, groupMuted } = await isMutedInGroup(groupId)
              groupModule.dispatch(updateGroup(groupId, { groupMuted, remainingTime }))
            })()

          limits({
            conversationId,
            notificationMessage,
            operatorId: event.operatorId,
            memberId: event.memberId,
            groupInformStatus: group?.groupInformStatus,
          })

          break

        // 群禁言
        case "GROUP_MUTE":
          groupModule.dispatch(updateGroup(groupId, { groupMuted: event.muted }))

          // 后台群通知权限关闭时，不显示
          if (group?.groupInformStatus !== 1) return

          messagesModule.dispatch(
            updateMessage({
              conversationId,
              id: notificationMessage.id,
              properties: notificationMessage,
            }),
          )
          setConversationLatestMessage(notificationMessage, false)

          break

        // 编辑群名称
        case "GROUP_EDIT_NAME": {
          groupModule.dispatch(updateGroup(groupId, { name: event.name }))

          updateConversationDB(conversationId, {
            name: event.name,
          })

          // 后台群通知权限关闭时，不显示
          if (group?.groupInformStatus !== 1) return

          // const isGroupChatMember = groupModule.getState().groupMembers[event.operatorId]

          // 如果修改人在群组内，则为群管理修改，将消息写入本地会话存储，其他方式丢弃
          // if (isGroupChatMember) {
          messagesModule.dispatch(
            updateMessage({
              conversationId,
              id: notificationMessage.id,
              properties: notificationMessage,
            }),
          )
          setConversationLatestMessage(notificationMessage, false)
          // }

          break
        }

        // 群私密
        case "GROUP_PRIVATE":
          groupModule.dispatch(updateGroup(groupId, { isPrivateChat: event.status === 1 }))
          break

        // 邀请好友进群，但不是好友关系
        case "GROUP_INVITE_ERROR": {
          // 后台群通知权限关闭时，不显示
          if (group?.groupInformStatus !== 1) return

          notificationMessage.fromUserId = event.userId
          messagesModule.dispatch(
            updateMessage({ conversationId, id: notificationMessage.id, properties: notificationMessage }),
          )
          setConversationLatestMessage(notificationMessage, false)
          break
        }

        // 邀请好友进群，但不是好友关系
        case "GROUP_INVITE_BLACK_ERROR": {
          // 后台群通知权限关闭时，不显示
          if (group?.groupInformStatus !== 1) return

          notificationMessage.fromUserId = event.userId
          messagesModule.dispatch(
            updateMessage({ conversationId, id: notificationMessage.id, properties: notificationMessage }),
          )
          setConversationLatestMessage(notificationMessage, false)
          break
        }

        // 开启或关闭群成员查看历史
        case "GROUP_IS_SHOW_HISTORY_MESSAGE": {
          // 后台群通知权限关闭时，不显示
          if (group?.groupInformStatus !== 1) return

          notificationMessage.fromUserId = event.userId
          messagesModule.dispatch(
            updateMessage({ conversationId, id: notificationMessage.id, properties: notificationMessage }),
          )
          setConversationLatestMessage(notificationMessage, false)

          break
        }

        default:
          console.error(`未处理的群组事件类型:${{ groupEvent }}`)
          break
      }
    },
    [leaveGroup, setConversationLatestMessage, fetchGroup, createConversation, switchConversation],
  )

  return { handleGroupEvent }
}
