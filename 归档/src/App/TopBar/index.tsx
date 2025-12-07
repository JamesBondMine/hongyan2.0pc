import { useClickAway, useToggle } from "ahooks"
import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { useTranslation } from "react-i18next"
import { useLocation, useNavigate } from "react-router"

import { ReactComponent as NetworkSpeedIcon } from "~/App/Login/assets/icon-networkSpeed.svg"
import { Dialog, UserSelectModal } from "~/components"
import { User } from "~/entities"
import {
  useCreateGroupSendingAssistant,
  useFetchGroups,
  useFlashToast,
  useSearchUsersResult,
  useSwitchConversation,
  useUnsetGlobalSearchResults,
  useUnsetUsersSearchResultIds,
} from "~/hooks"
import { useRect } from "~/hooks/utils/useRect"
import { SMALL_SCREEN_URL } from "~/router/constant"
import { groups, users } from "~/services"
import { hideQuickApplication, operateNetworkDetectionModal } from "~/StateManager/Popup/processor"
import { type RootState, useAppSelector } from "~/store"
import { Grid } from "~/system"
import { useTheme } from "~/theme"
import { isShowErrorMessage } from "~/utils/service"
import { useCurrentRoleConfigById } from "~/websocket/hooks/useCurrentUserRoleConfig"

import { ReactComponent as CreateGroupIcon } from "./assets/icon-create-group.svg"
import { ReactComponent as FriendSearchIconSelected } from "./assets/icon-friend-search-selected.svg"
import { ReactComponent as FriendSearchIcon } from "./assets/icon-friend-search.svg"
import { ReactComponent as GlobalSearchIcon } from "./assets/icon-global-search.svg"
import { ReactComponent as GroupSendIcon } from "./assets/icon-groupSend.svg"
import SearchGlobalModal from "./SearchGlobalModal"
import { SearchInput } from "./SearchInput"
import { SearchUserResultListItem } from "./SearchUserResultListItem"

type SearchInputItem = "NONE" | "GLOBAL" | "USER"

/**
 * 顶端栏
 *
 * @returns 顶端栏节点
 */
export const TopBar: React.FC = () => {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const location = useLocation()
  const { isPlatformMobile } = useAppSelector((state: RootState) => state.app)
  const selectedStatus = useMemo(() => {
    if (!isPlatformMobile) {
      // 大屏情况不显示选中状态
      return {
        greateGroupIconSelected: false,
        globalSearchSelected: false,
        friendSearchSelected: false,
      }
    }

    // 仅小屏情况下显示选中状态
    return {
      greateGroupIconSelected: location.pathname.startsWith("/conversation/friend/100001"), // 群发助手
      globalSearchSelected: location.pathname.startsWith("/conversation/search"), // 全局搜索
      friendSearchSelected: location.pathname.startsWith(SMALL_SCREEN_URL.toolBarSearchUser), // 搜索用户
    }
  }, [location.pathname, isPlatformMobile])

  const { theme } = useTheme()
  const flashToast = useFlashToast()
  const createGroupSendingAssistant = useCreateGroupSendingAssistant()
  const fillIcon = useMemo(() => theme.palette.appSearchInput.foregroundIcon, [theme])

  const [value, setValue] = useState<string>("")
  const [confirmLoading, setConfirmLoading] = useState(false)
  const userSearchInputRef = useRef<HTMLDivElement>(null)
  const [globalOpen, setGlobalOpen] = useState(false)
  const [isSelf, setIsSelf] = useState(false)
  // 从角色中判断 添加好友和创建群聊
  const { roleConfig } = useCurrentRoleConfigById()
  const { allowAddFriend, createGroup, groupHairAssistant } = roleConfig || ({} as unknown)

  const userSearchInputGeometry = useRect(userSearchInputRef)
  const [activatedSearchInputItem, setActivatedSearchInputItem] = useState<SearchInputItem>("NONE")

  const unsetGlobalSearchResults = useUnsetGlobalSearchResults()

  const searchUsersResult = useSearchUsersResult()
  const unsetUsersSearchResultIds = useUnsetUsersSearchResultIds()

  const onSearchUsers = useCallback(() => {
    if (!value) {
      unsetUsersSearchResultIds()

      return
    }

    users
      .searchUsersByKeyword(value)
      .then((res) => {
        if (res === "self") {
          setIsSelf(true)
        } else {
          setIsSelf(false)
        }
      })
      .catch((error: any) => {
        if (isShowErrorMessage(error)) {
          flashToast(error.message)
        }
      })
  }, [unsetUsersSearchResultIds, value, flashToast])

  const [showCreateGroupModal, { setLeft: closeCreateGroupModal, setRight: openCreateGroupModal }] = useToggle()
  // 确认创建群组

  const fetchGroups = useFetchGroups()
  const switchConversation = useSwitchConversation()
  const onCreateGroup = useCallback(
    async (users: Array<User & { targetId?: string }>) => {
      setConfirmLoading(true)
      try {
        await groups.createGroup(
          users.map((item) => {
            return {
              nickname: item.nickname,
              id: item.targetId || (item.id as string),
            }
          }),
        )
        // 创建群组后，拉取增量数据
        await fetchGroups()

        closeCreateGroupModal()
      } catch (error: any) {
        if (isShowErrorMessage(error)) {
          flashToast(error.message)
        }
      }
      setConfirmLoading(false)
    },
    [flashToast, closeCreateGroupModal],
  )
  const onConversationClick = useCallback(async () => {
    // 关闭快应用
    hideQuickApplication()
    // 查询并创建群发助手
    await createGroupSendingAssistant()
    //切换到当前会话会话
    switchConversation("FRIEND-100001")
  }, [switchConversation])

  const onCancelExpand = () => {
    setActivatedSearchInputItem("NONE")
    unsetGlobalSearchResults()
  }

  useClickAway(() => {
    if (location.pathname === "/conversation/search") {
      return
    }

    setActivatedSearchInputItem("NONE")
    unsetGlobalSearchResults()
  }, [userSearchInputRef])

  useEffect(() => {
    setActivatedSearchInputItem("NONE")
  }, [isPlatformMobile])

  const onIconClick = useCallback(() => {
    if (!isPlatformMobile) {
      if (location.pathname === SMALL_SCREEN_URL.toolBarSearchUser) return

      setActivatedSearchInputItem("USER")

      return
    }

    navigate(SMALL_SCREEN_URL.toolBarSearchUser)
  }, [isPlatformMobile, location.pathname])

  const onClickSearch = () => {
    // 如当前页面为搜索独立页面则禁止交互
    if (location.pathname === "/conversation/search") {
      return
    }

    if (isPlatformMobile) {
      navigate("/conversation/search")
    } else {
      setGlobalOpen(true)
    }
  }

  return (
    <>
      <Grid container flexGrow={1} data-webkit-app-region-drag={true} />

      <Grid container flexDirection="row" alignItems="center" gap={12} px={12} data-webkit-app-region-drag={true}>
        {Boolean(groupHairAssistant?.configValue) && (
          <Grid
            container
            alignItems="center"
            justifyContent="center"
            width={28}
            height={28}
            borderRadius={14}
            bgcolor="appSearchInput.background"
            sx={{
              cursor: "pointer",
              "& svg path": { fill: fillIcon },
            }}
            data-webkit-app-region-drag={false}
            onClick={onConversationClick}
          >
            <GroupSendIcon />
          </Grid>
        )}
        <Grid
          container
          justifyContent="center"
          alignItems="center"
          width={28}
          height={28}
          borderRadius={14}
          bgcolor="appSearchInput.background"
          data-webkit-app-region-drag={false}
          onClick={onClickSearch}
          sx={{
            cursor: "pointer",
            "& svg path": { fill: fillIcon },
          }}
        >
          <GlobalSearchIcon />
        </Grid>

        {Boolean(allowAddFriend?.configValue) && (
          <SearchInput
            ref={userSearchInputRef}
            placeholderText={t("用户搜索占位符")}
            expanded={activatedSearchInputItem === "USER"}
            onCancelExpand={onCancelExpand}
            icon={selectedStatus.friendSearchSelected ? <FriendSearchIconSelected /> : <FriendSearchIcon />}
            onEnter={onSearchUsers}
            onClick={onIconClick}
            value={value}
            setValue={setValue}
            style={{ justifyContent: "center" }}
          />
        )}
        {Boolean(createGroup?.configValue) && (
          <Grid
            container
            alignItems="center"
            justifyContent="center"
            width={28}
            height={28}
            borderRadius={14}
            bgcolor="appSearchInput.background"
            sx={{
              cursor: "pointer",
              "& svg path": { fill: fillIcon },
            }}
            data-webkit-app-region-drag={false}
            onClick={() => {
              openCreateGroupModal()
            }}
          >
            <CreateGroupIcon />
          </Grid>
        )}
        <Grid
          container
          alignItems="center"
          justifyContent="center"
          width={28}
          height={28}
          borderRadius={14}
          bgcolor="appSearchInput.background"
          sx={{
            cursor: "pointer",
            "& svg path": { fill: fillIcon },
          }}
          data-webkit-app-region-drag={false}
          onClick={() => {
            operateNetworkDetectionModal(true)
          }}
        >
          <NetworkSpeedIcon height="18px" width="18px" />
        </Grid>
      </Grid>
      {activatedSearchInputItem === "USER" && searchUsersResult && (
        <Dialog
          width={305}
          anchorX={userSearchInputGeometry?.right}
          anchorY={userSearchInputGeometry?.bottom}
          offsetY={8}
          onClickAway={unsetUsersSearchResultIds}
        >
          {searchUsersResult.length === 0 ? (
            <Grid container justifyContent="center" p={14} fontSize={14} lineHeight="14px" color="text.foreground">
              {isSelf ? t("这是你自己的账号哦~") : t("用户搜索结果为空提示语句")}
            </Grid>
          ) : (
            <Grid display="flex" flexDirection="column" alignItems="stretch">
              {searchUsersResult.map((user) => (
                <SearchUserResultListItem key={user.id} user={user} setValue={setValue} />
              ))}
            </Grid>
          )}
        </Dialog>
      )}
      {/* SIGN-快速创建群聊 */}
      {showCreateGroupModal && (
        <UserSelectModal
          type="selectMember"
          confirmLoading={confirmLoading}
          minCount={2}
          maxCount={200}
          onConfirm={onCreateGroup}
          onCancel={closeCreateGroupModal}
        />
      )}
      {/* 全局搜索弹窗 */}
      {globalOpen && <SearchGlobalModal setGlobalOpen={setGlobalOpen} />}
    </>
  )
}
