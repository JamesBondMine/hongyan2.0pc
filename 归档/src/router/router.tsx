import { createBrowserRouter, createHashRouter, RouterProvider } from "react-router-dom"

import { App } from "~/App"
import { ContactBookLayout } from "~/App/Layout/ContactBookLayout"
import DiscoverPage from "~/App/Layout/DiscoverPage"
import GroupingLayout from "~/App/Layout/GroupingLayout"
import LayoutConversation from "~/App/Layout/LayoutConversation"
import LoginAccount from "~/App/Login/account"
import { VerifyDeviceSecurityCode } from "~/App/Login/deviceSecurityCode"
import LoginForget from "~/App/Login/forget"
import LoginForgetPhone from "~/App/Login/forget/phone"
import LoginLoading from "~/App/Login/loading"
import LoginNetwork from "~/App/Login/network"
import OssResult from "~/App/Login/ossResult"
import LoginRegister from "~/App/Login/register"
import LoginRegisterInformation from "~/App/Login/register/information"
import LoginRegisterPhone from "~/App/Login/register/phone"
import LoginScanCode from "~/App/Login/scanCode"
import { ChildModal } from "~/App/Popup/ChildModal"
import { PictureOrVideoModal } from "~/App/Popup/PictureOrVideoModal"
import { AboutUs } from "~/App/Settings/AboutUs"
import { AccountSecurity } from "~/App/Settings/AccountSecurity"
import { General } from "~/App/Settings/General"
import { NotifiCations } from "~/App/Settings/NotifiCations"
import { PrivacySet } from "~/App/Settings/PrivacySet"
import { ShortCutKey } from "~/App/Settings/ShortCutKey"
import { TrantionManage } from "~/App/Settings/TrantionManage"
import { SmallScreenToolBarSearchUser } from "~/App/TopBar/SearchUser"
import SearchView from "~/App/TopBar/SearchView"
import { BlockListView } from "~/App/View/BlocklistView"
import { ChatView } from "~/App/View/ChatView/ChatView"
import { EmptyChatView } from "~/App/View/EmptyChatView"
import { EmptyGroupingView } from "~/App/View/EmptyGroupingView"
import { FavoritesView } from "~/App/View/FavoritesView/FavoritesView"
import { FriendRequestsView } from "~/App/View/FriendRequestsView"
import { FriendsView } from "~/App/View/FriendsView"
import { GroupNotificationsView } from "~/App/View/GroupNotificationsView"
import AddNewGroupSendingAssistantView from "~/App/View/GroupSendingAssistant/AddNewGroupSendingAssistantView"
import { GroupsView } from "~/App/View/GroupsView/GroupsView"
import { NotFound404Page } from "~/App/View/NotFound404Page"
import Setting from "~/App/View/Settings"

export const createRouter = import.meta.env.DEV ? createBrowserRouter : createHashRouter
export const router = createRouter([
  {
    path: "/",
    element: <App />,
    children: [
      {
        path: "conversation",
        element: <LayoutConversation />,
        children: [
          {
            index: true,
            element: <EmptyChatView />,
          },
          {
            path: ":type/:id",
            element: <ChatView />,
          },
          {
            path: "search",
            element: <SearchView />,
          },
          // 新建群发
          {
            path: "create-group-message",
            element: <AddNewGroupSendingAssistantView />,
          },
        ],
      },
      {
        path: "grouping",
        element: <GroupingLayout />,
        children: [
          {
            index: true,
            element: <EmptyGroupingView />,
            // element: <EmptyChatView />,
          },
          {
            path: ":type/:id",
            element: <ChatView />,
          },
        ],
      },
      {
        path: "discoverPage",
        element: <DiscoverPage />,
      },

      {
        path: "settings",
        children: [
          { index: true, element: <Setting /> },
          { path: "favorites", element: <FavoritesView /> },
          { path: "accountSecurity", element: <AccountSecurity /> },
          { path: "privacy", element: <PrivacySet /> },
          { path: "translate", element: <TrantionManage /> },
          { path: "general", element: <General /> },
          { path: "notifications", element: <NotifiCations /> },
          { path: "shortcutKey", element: <ShortCutKey /> },
          { path: "about", element: <AboutUs /> },
        ],
      },
      {
        path: "contactBook",
        element: <ContactBookLayout />,
        children: [
          {
            path: "friendRequests",
            element: <FriendRequestsView />,
          },
          {
            path: "friends",
            element: <FriendsView />,
          },
          {
            path: "groups",
            element: <GroupsView />,
          },
          {
            path: "groupNotifications",
            element: <GroupNotificationsView />,
          },
          {
            // 黑名单  BLOCKLIST
            path: "blockList",
            element: <BlockListView />,
          },
        ],
      },
      {
        path: "toolBar/serachUser",
        element: <SmallScreenToolBarSearchUser />,
      },
    ],
  },
  {
    path: "/login/network",
    element: <LoginNetwork />,
  },
  {
    path: "/login/network/error",
    element: <OssResult />,
  },
  {
    path: "/login",
    element: <LoginAccount />,
  },
  {
    path: "/login/securityCode",
    element: <VerifyDeviceSecurityCode />,
  },
  {
    path: "/login/register",
    element: <LoginRegister />,
  },
  {
    path: "/login/register/information",
    element: <LoginRegisterInformation />,
  },
  {
    path: "/login/register/:type",
    element: <LoginRegisterPhone />,
  },
  {
    path: "/login/forget",
    element: <LoginForget />,
  },
  {
    path: "/login/forget/:type",
    element: <LoginForgetPhone />,
  },
  {
    path: "/login/scan-code",
    element: <LoginScanCode />,
  },
  {
    path: "/login/loading",
    element: <LoginLoading />,
  },
  {
    path: "/picture-Videomodal",
    element: <PictureOrVideoModal />,
  },
  {
    path: "/childModal",
    element: <ChildModal />,
  },
  {
    path: "*",
    element: <NotFound404Page />,
  },
])

export const Router = () => <RouterProvider router={router} />

// export const Routes = () => useRoutes(routes)
