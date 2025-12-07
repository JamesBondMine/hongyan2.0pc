import { useEffect, useMemo } from "react"
import { useTranslation } from "react-i18next"
import { useSelector } from "react-redux"
import { useLocation, useNavigate } from "react-router"

import { DEFAULT_FRIEND_ID } from "~/constant"
import { useGroupNotificationsCount, useRawJumpToTheConversation } from "~/hooks"
import { CONVERSATION_TYPE } from "~/proto"
import { useUserModel } from "~/StateManager"
import { RootState } from "~/store"
import { Grid } from "~/system"
import { mySessionStorage } from "~/utils/mySessionStorage"
import { useCurrentRoleConfigById } from "~/websocket/hooks/useCurrentUserRoleConfig"

import { ReactComponent as FileAssistantIcon } from "./assets/icon-file-assistant.svg"
import { ReactComponent as FriendRequestsIcon } from "./assets/icon-friend-requests.svg"
import { ReactComponent as FriendsIcon } from "./assets/icon-friends.svg"
import { ReactComponent as GroupsNotificationsIcon } from "./assets/icon-group-notifications.svg"
import { ReactComponent as GroupsIcon } from "./assets/icon-groups.svg"
import { ContactsPanelCard } from "./ContactsPanelCard"
import { useContactsViewEffect } from "./hooks"

/**
 * 通讯录面版
 *
 * @returns 通讯录面版节点
 */
export const ContactsPanel: React.FC = () => {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const location = useLocation()
  const { isPlatformMobile } = useSelector((state: RootState) => state.app)
  const incomingInvitationsCount = useUserModel("userInvitationsNum")
  const { roleConfig: isShowFileAssistant } = useCurrentRoleConfigById("isShowFileAssistant")

  useContactsViewEffect()

  const rawJumpToTheConversation = useRawJumpToTheConversation()
  const onConversationClick = () => {
    rawJumpToTheConversation({ targetId: DEFAULT_FRIEND_ID.FILE_ASSISTANT, type: CONVERSATION_TYPE.FRIEND })
  }

  // const incomingInvitationsCount = useIncomingInvitationsCount()
  const groupNotificationsCount = useGroupNotificationsCount()

  const onPanelCardItemClick = (path: string) => {
    navigate(path)
    // 把点击过的地址存到session中
    mySessionStorage.set("PanelCardItemPath", path)
  }

  const PanelCardList = useMemo(() => {
    const baseCards: {
      key: string
      number: number
      path?: string
      selectedPath?: string[]
      iconNode: React.ReactNode
      titleNode: string
      showRedDot?: boolean
    }[] = [
      {
        key: "FRIEND_REQUESTS",
        number: incomingInvitationsCount,
        path: "/contactBook/friendRequests",
        iconNode: <FriendRequestsIcon />,
        titleNode: t("好友邀请视图"),
      },
      {
        key: "FRIENDS",
        number: 0,
        path: "/contactBook/friends",
        selectedPath: ["/contactBook/friends", "/contactBook/blockList"],
        iconNode: <FriendsIcon />,
        titleNode: t("好友管理视图"),
      },
      {
        key: "GROUPS",
        number: 0,
        path: "/contactBook/groups",
        iconNode: <GroupsIcon />,
        titleNode: t("群聊管理视图"),
      },
      {
        key: "GROUPS_NOTIFICATIONS",
        number: groupNotificationsCount,
        path: "/contactBook/groupNotifications",
        iconNode: <GroupsNotificationsIcon />,
        titleNode: t("群通知管理视图"),
        showRedDot: Boolean(groupNotificationsCount),
      },
    ]

    if (isShowFileAssistant?.configValue) {
      baseCards.push({
        key: "FILE_ASSISTANTICON",
        number: 0,
        iconNode: <FileAssistantIcon />,
        titleNode: t("文件助手"),
      })
    }

    return baseCards
  }, [incomingInvitationsCount, groupNotificationsCount, isShowFileAssistant, t])

  useEffect(() => {
    // 如果是大屏，判断session中是否有值，有值path则为其值，没有值进入默认界面/contactBook/friendRequests
    if (!isPlatformMobile) {
      const value = mySessionStorage.get("PanelCardItemPath")
      navigate(value || "/contactBook/friendRequests")
    }
  }, [isPlatformMobile, navigate])

  return (
    <>
      <Grid container pt={20} pl={16} pb={16} color="common.foreground" typography="title" fontWeight={600}>
        {t("通讯录")}
      </Grid>
      {PanelCardList.map((item) => {
        const { key, path, selectedPath, ...rest } = item

        return (
          <ContactsPanelCard
            key={key}
            selected={selectedPath ? selectedPath.includes(location.pathname) : location.pathname === path}
            onClick={() => {
              if (key !== "FILE_ASSISTANTICON") {
                onPanelCardItemClick(path as string)

                return
              }

              // 文件助手固定跳此界面
              onConversationClick()
            }}
            {...rest}
          />
        )
      })}
    </>
  )
}
