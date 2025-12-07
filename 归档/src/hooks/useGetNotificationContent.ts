import { useCallback } from "react"
import { useTranslation } from "react-i18next"

import { impossibleNickName } from "~/App/View/NotificationMessageContent"
import { Message } from "~/entities"
import type { TranslationKey } from "~/i18n"
import type { ChatErrorGroupEvent, GroupNotificationsObject, NotificationMessageObject } from "~/proto"
import { session } from "~/session"
import { getUserById } from "~/StateManager"
import { EntityId, wrapMessageContentUserId } from "~/utils"

/**
 * 时间单位
 */
type TimeUnit = "分钟" | "小时" | "天"

/**
 * 将禁言时长从分钟映射为国际化文本需要的信息
 */
const DURATION_I18N_MAPPING: Record<number, { value: number; unit: TimeUnit } | undefined> = {
  10: { value: 10, unit: "分钟" },
  60: { value: 1, unit: "小时" },
  720: { value: 12, unit: "小时" },
  1440: { value: 24, unit: "小时" },
  10080: { value: 7, unit: "天" },
  43200: { value: 30, unit: "天" },
}

/**
 * 群聊错误映射为翻译键
 */
const CHAT_ERROR_TKEY_MAPPING: Record<ChatErrorGroupEvent["event"]["type"], TranslationKey> = {
  REMOVED: "用户被移除后在群内发送消息系统消息",
  DISSOLVED: "用户在已解散的群内发送消息系统消息",
  GROUP_MUTED: "用户在开启群禁言的群内发送消息系统消息",
}

/**
 * 获取通知内容，并使用转义字符括住用户 ID
 *
 * @returns 通知内容或 undefined
 */
export const useGetNotificationContent = () => {
  const { t } = useTranslation()
  // const getUser = useGetUser()

  const renderContent = useCallback((id: EntityId, plain?: boolean, message?: Message) => {
    if (plain) {
      const user = getUserById(id)
      const nickname = user?.remarks || user?.nickname || user?.username || (message as Message)?.senderName

      return `${t("左引号")}${nickname === undefined ? impossibleNickName : nickname}${t("右引号")} `
    } else {
      return wrapMessageContentUserId(id)
    }
  }, [])

  return useCallback(
    (message: NotificationMessageObject | GroupNotificationsObject, plain?: boolean) => {
      const { body } = message
      const { event } = body

      if (body.type === "FRIEND") {
        switch (event.type) {
          case "FRIEND_MESSAGE_CLEAR_TIME": {
            const { freq, userId, userNick } = event.event

            if (userId === session.userId) {
              if (freq === 0) {
                return t("您已关闭了自动删除")
              } else {
                return t("您已设置自动删除几天前的消息", { freq })
              }
            } else {
              if (freq === 0) {
                return t("某人已关闭了自动删除", { userNick })
              } else {
                return t("某人已设置自动删除几天前的消息", { freq, userNick })
              }
            }
          }
        }
      }

      // const currentMember = getGroupById((message as Message).targetId)?.members?.[session.userId]
      switch (event.type) {
        case "GROUP_MESSAGE_CLEAR_TIME": {
          const { freq, userId, userNick } = event.event

          if (userId === session.userId) {
            if (freq === 0) {
              return t("您已关闭了自动删除")
            } else {
              return t("您已设置自动删除几天前的消息", { freq })
            }
          } else {
            if (freq === 0) {
              return t("某人已关闭了自动删除", { userNick })
            } else {
              return t("某人已设置自动删除几天前的消息", { freq, userNick })
            }
          }
        }
        case "GROUP_INVITE": {
          const { operatorId, memberIds, isGroupQrCode } = event.event
          // const currentUserInGroupMemberRole = (message as Message)?.currentUserInGroupMemberRole

          if (!isGroupQrCode) {
            return t("用户创建群组系统消息", {
              operator: session.userId === operatorId ? t("系统消息主语你") : renderContent(operatorId, plain),
              members: memberIds
                .filter((memberId) => memberId !== operatorId)
                .map((mId) => renderContent(mId, plain))
                .join(t("系统消息昵称分隔符")),
            })
          }

          return t("通过扫描二维码加入了群聊", {
            member: session.userId === memberIds[0] ? t("系统消息主语你") : renderContent(memberIds[0], plain),
          })
        }
        case "GROUP_JOIN": {
          const { memberId } = event.event

          return t("用户加入群聊系统消息", { member: renderContent(memberId, plain) })
        }
        case "GROUP_LEAVE": {
          const { memberId } = event.event

          return t("用户退出群聊系统消息", { member: renderContent(memberId, plain) })
        }
        case "GROUP_REMOVE_MEMBER": {
          const { memberId, operatorId } = event.event

          if (session.userId === memberId) {
            return t("群成员被管理员移除系统消息")
          }

          return t("管理员移除群成员系统消息", {
            member: renderContent(memberId, plain),
            operator: renderContent(operatorId, plain),
          })
        }

        case "GROUP_DISSOLVE": {
          return t("群主解散群组系统消息")
        }
        case "GROUP_TRANSFER_OWNER": {
          const { memberId, operatorId } = event.event

          return t("群主转移群主系统消息", {
            member: renderContent(memberId, plain),
            operator: renderContent(operatorId, plain),
          })
        }
        case "GROUP_MUTE": {
          const { operatorId, muted, isAdmin = false, nickname = "" } = event.event

          return t(muted ? "管理员开启群禁言系统消息" : "管理员关闭群禁言系统消息", {
            operator: renderContent(operatorId, plain),
          })
        }
        case "GROUP_INVITATION": {
          const { operatorId, muted } = event.event

          return t(muted ? "管理员开启群邀请系统消息" : "管理员关闭群邀请系统消息", {
            operator: renderContent(operatorId, plain),
          })
        }
        case "GROUP_MUTE_MEMBER": {
          const { memberId, operatorId, muted, duration: durationMinutes } = event.event
          const durationI18n = DURATION_I18N_MAPPING[durationMinutes]
          const duration =
            durationI18n &&
            t(`时间${durationI18n.unit}格式化_${durationI18n.value === 1 ? "单数" : "复数"}`, {
              n: durationI18n.value,
            })

          return t(
            muted
              ? duration === undefined
                ? "管理员开启群成员永久禁言系统消息"
                : "管理员开启群成员定时禁言系统消息"
              : "管理员关闭群成员禁言系统消息",
            {
              member: renderContent(memberId, plain),
              operator: renderContent(operatorId, plain),
              duration,
            },
          )
        }
        case "GROUP_EDIT_NAME": {
          const { operatorId, name } = event.event

          return t("管理员修改群名称系统消息", {
            operator: renderContent(operatorId, plain),
            name,
          })
        }
        case "GROUP_EDIT_AVATAR": {
          const { operatorId } = event.event

          return t("管理员修改群头像系统消息", { operator: renderContent(operatorId, plain) })
        }
        case "GROUP_EDIT_OPERATORS": {
          const { memberIds, operatorId, added } = event.event

          return t(added ? "群主设置管理员系统消息" : "群主移除管理员系统消息", {
            operator: renderContent(operatorId, plain),
            members: memberIds.map((item) => renderContent(item, plain)).join(t("系统消息昵称分隔符")),
          })
        }
        case "GROUP_EDIT_ANNOUNCEMENT": {
          return `[${t("群公告")}] ${t("管理员编辑群公告系统消息", {
            operator: renderContent((message as Message)?.fromUserId, plain, message as Message),
          })}`
        }
        case "GROUP_DELETE_ANNOUNCEMENT": {
          const { operatorId } = event.event

          return t("管理员清除群公告系统消息", { operator: renderContent(operatorId, plain) })
        }
        case "GROUP_CHAT_ERROR": {
          const { type } = event.event

          return t(CHAT_ERROR_TKEY_MAPPING[type])
        }
        case "GROUP_INVITE_ERROR": {
          const { targetUserId } = event.event

          return t("用户邀请单向好友加入群聊系统消息", {
            nickname: renderContent(targetUserId, plain),
          })
        }
        case "GROUP_INVITE_BLACK_ERROR": {
          const { targetUserId } = event.event

          return t("用户邀请单向被拉黑好友加入群聊系统消息", {
            nickname: renderContent(targetUserId, plain),
          })
        }

        case "GROUP_IS_SHOW_HISTORY_MESSAGE": {
          const { status, userId } = event.event
          // const { nickname } = (message as Message).senderGroupMemberInfo as GroupMember

          if (status === 1) {
            return t("群管理已开启新成员历史消息查看", { nickname: renderContent(userId, plain) })
          } else {
            return t("群管理已关闭新成员历史消息查看", { nickname: renderContent(userId, plain) })
          }
        }

        default:
          return
      }
    },
    [renderContent, t],
  )
}
