import { useEffect, useMemo } from "react"

// import { AccountSecurity } from "~/App/Settings/AccountSecurity"
// import { TrantionManage } from "~/App/Settings/TrantionManage"
import { useNetworkStatus, useSetting, useUnsetAllDialogs } from "~/hooks"

import { BlockListView } from "./BlocklistView"
import { ChatView } from "./ChatView/ChatView"
import { EmptyChatView } from "./EmptyChatView"
import { EmptyGroupingView } from "./EmptyGroupingView"
// import { FavoritesView } from "./FavoritesView/FavoritesView"
import { FriendRequestsView } from "./FriendRequestsView"
import { FriendsView } from "./FriendsView"
// import { GroupNotificationsView } from "./GroupNotificationsView"
// import { GroupsView } from "./GroupsView/GroupsView"
// import { SettingsView } from "./Settings/SettingsView"

/**
 * 视图
 *
 * @returns 视图节点
 */
export const View: React.FC = () => {
  const viewKey = useSetting("viewKey")
  const unsetAllDialogs = useUnsetAllDialogs()
  // useNetworkStatus()
  useEffect(() => {
    unsetAllDialogs()
  }, [unsetAllDialogs, viewKey])

  // 缓存好友邀请视图
  const FriendRequestsViewMemo = useMemo(() => {
    return <FriendRequestsView />
  }, [])

  return (
    <>
      {viewKey === "EMPTY_CHAT" && <EmptyChatView />}
      {viewKey === "EMPTY_GROUPING" && <EmptyGroupingView />}
      {(viewKey === "FRIEND_CHAT" || viewKey === "GROUP_CHAT") && <ChatView />}
      {viewKey === "FRIEND_REQUESTS" && FriendRequestsViewMemo}
      {viewKey === "FRIENDS" && <FriendsView />}
      {viewKey === "BLOCKLIST" && <BlockListView />}
      {/* {viewKey === "GROUPS" && <GroupsView />} */}
      {/* {viewKey === "SETTINGS" && <SettingsView />} */}
      {/* {viewKey === "ACCOUNT_SECURITY" && <AccountSecurityView />} */}
      {/* {viewKey === "MESSAGE_NOTIFICATIONS" && <MessageNotificationsView />} */}
      {/* {viewKey === "GROUPS_NOTIFICATIONS" && <GroupNotificationsView />} */}
      {/* {viewKey === "FAVORITES" && <FavoritesView />} */}
      {/* {viewKey === "ACCOUNT" && <AccountSecurity />} */}
      {/* {viewKey === "TRANSITION" && <TrantionManage />} */}
    </>
  )
}
