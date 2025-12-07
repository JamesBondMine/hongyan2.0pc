import { Box } from "@mui/system"
import { useToggle } from "ahooks"
import { t } from "i18next"
import { findIndex } from "lodash"
import { ChangeEvent, Dispatch, SetStateAction, useMemo, useRef, useState } from "react"

import { Dialog, EntityAvatar, SearchInput } from "~/components"
import { VirtuosoList } from "~/components/virtuoso"
import { useFlashToast, useStopPropagation } from "~/hooks"
import { useRect } from "~/hooks/utils/useRect"
import { useTheme } from "~/theme"
import { matchString } from "~/utils"

import { ReactComponent as ArrowIcon } from "../../assets/icon-arrow-fill.svg"
import { ReactComponent as CheckIcon } from "../../assets/icon-check-fill.svg"

export type ChatHistoryUserFilterOptionItemType = {
  id: string
  userUid: string
  avatar: string
  nickname: string
  username: string
  nicknameInGroup?: string
  remarks?: string
}

type ChatHistoryUserFilterMultiplePropsType = {
  // 筛选用户列表
  filterUserList: ChatHistoryUserFilterOptionItemType[]
  // 搜索类型
  searchType: string
  // 当前类型选中用户
  selectedFilterUsers: Record<string, ChatHistoryUserFilterOptionItemType[]>
  // 设置选中用户
  setSelectedFilterUsers: Dispatch<SetStateAction<Record<string, ChatHistoryUserFilterOptionItemType[]>>>
}

/**
 * 会话历史记录用户筛选多选下拉框
 */
export const ChatHistoryUserFilterMultiple = (props: ChatHistoryUserFilterMultiplePropsType) => {
  const { filterUserList, searchType, selectedFilterUsers, setSelectedFilterUsers } = props
  const { theme } = useTheme()
  const flashToast = useFlashToast()
  const [userFilterPopup, { setLeft: closeUserFilterPopup, setRight: openUserFilterPopup }] = useToggle(false)
  // 搜索关键词
  const [searchKeyword, setSearchKeyword] = useState("")
  // 用户筛选显示位置
  const chatHistoryUserFilterRef = useRef<HTMLDivElement>(null)
  const chatHistoryUserFilterGeometry = useRect(chatHistoryUserFilterRef)

  // 显示用户名
  const showUserTitle = (user: ChatHistoryUserFilterOptionItemType) => {
    return user.remarks || user.nicknameInGroup || user.nickname || user.username || ""
  }

  // 搜索用户结果
  const searchFilterUserList = useMemo(() => {
    if (!searchKeyword) return filterUserList

    return filterUserList.filter(
      (user) =>
        matchString(user.remarks, searchKeyword) ||
        matchString(user.nicknameInGroup, searchKeyword) ||
        matchString(user.nickname, searchKeyword) ||
        matchString(user.username, searchKeyword),
    )
  }, [filterUserList, searchKeyword])

  // 当前类型已选中用户
  const selectedUsers = useMemo(() => {
    return selectedFilterUsers[searchType] || []
  }, [searchType, selectedFilterUsers])

  // 关闭下拉框
  const handleCloseUserFilter = useStopPropagation(() => {
    closeUserFilterPopup()
    setSearchKeyword("")
  })

  // 显示下拉框
  const handleShowUserFilter = useStopPropagation(() => {
    openUserFilterPopup()
  })

  // 触发搜索用户
  const handleChangeSearch = (event: ChangeEvent<HTMLInputElement>) => {
    const keyword = event.currentTarget.value.toLocaleLowerCase()
    setSearchKeyword(keyword)
  }

  // 是否选中当前
  const checkIsSelectedUser = (userId: string) => {
    return findIndex(selectedUsers, { userUid: userId }) !== -1
  }

  // 点击用户，选中用户
  const handleSelectedUser = (user: ChatHistoryUserFilterOptionItemType) => {
    if (selectedUsers.length >= 5) {
      flashToast(t("最多选择5个"))

      return
    }

    setSelectedFilterUsers((preUsers) => ({ ...preUsers, [searchType]: [...(preUsers[searchType] || []), user] }))
  }

  // 点击用户，取消选中
  const handleUnSelectedUser = (user: ChatHistoryUserFilterOptionItemType) => {
    setSelectedFilterUsers((preUsers) => ({
      ...preUsers,
      [searchType]: preUsers[searchType].filter((preUser) => preUser.userUid !== user.userUid),
    }))
  }

  // 点击用户，清空选中用户
  const handleClearSelectedUser = useStopPropagation(() => {
    setSelectedFilterUsers((preUsers) => ({
      ...preUsers,
      [searchType]: [],
    }))
  })

  return (
    <>
      {/* 触发按钮 */}
      <Box display="flex" alignItems="center" justifyContent="space-between">
        <Box
          ref={chatHistoryUserFilterRef}
          display="flex"
          alignItems="center"
          height={26}
          borderRadius={6}
          padding={6}
          boxSizing="border-box"
          bgcolor={theme.palette.mode === "dark" ? "#1f2123" : "#edeeed"}
          color={theme.palette.mode === "dark" ? "#c2c5ccb2" : "#333333"}
          sx={{ cursor: "pointer" }}
          onClick={handleShowUserFilter}
        >
          <Box fontSize={12} mr={6} color={selectedUsers.length > 0 ? "#4791ff" : undefined}>
            {t("来自用户")}
          </Box>
          {/* 有数据时 */}
          {selectedUsers.length > 0 && (
            <>
              <EntityAvatar mr={4} size={18} entity={selectedUsers.at(-1)} />
              {/* 超出一个时，只显示多余数量 */}
              {selectedUsers.length > 1 && (
                <Box fontSize={12} color="#4791ff">
                  +{selectedUsers.length - 1}
                </Box>
              )}
            </>
          )}
          {/* 无数据时 */}
          {!selectedUsers.length && (
            <Box display="flex" justifyContent="center" alignItems="center" width={14} height={14}>
              <ArrowIcon />
            </Box>
          )}
        </Box>
        {/* 重置按钮 */}
        {selectedUsers.length > 0 && (
          <Box fontSize={13} color="#4791ff" sx={{ cursor: "pointer" }} onClick={handleClearSelectedUser}>
            {t("重置")}
          </Box>
        )}
      </Box>
      {/* 下拉列表 */}
      {userFilterPopup && (
        <Dialog
          width={185}
          anchorX={chatHistoryUserFilterGeometry?.left}
          anchorY={chatHistoryUserFilterGeometry?.bottom}
          offsetY={6}
          placementX="RIGHT"
          onClickAway={handleCloseUserFilter}
        >
          <Box
            display="flex"
            flexDirection="column"
            width="100%"
            position="relative"
            borderRadius={8}
            overflow="hidden"
            border="1px solid"
            borderColor={theme.palette.mode === "dark" ? "#5f5f5fcc" : "#e6e6e6"}
            boxShadow="2px 2px 6px 0px #00000014"
          >
            <Box
              bgcolor="searchInput.background"
              borderBottom="1px solid"
              borderColor={theme.palette.mode === "dark" ? "#1f2123" : "#e6e6e6"}
            >
              <SearchInput placeholder={t("聊天记录搜索占位符")} value={searchKeyword} onChange={handleChangeSearch} />
            </Box>
            {/* 用户列表 */}
            <VirtuosoList
              style={{ height: 230 }}
              showScrollSeekPlaceholder
              scrollSeekPlaceholderHeight={48}
              data={searchFilterUserList}
              itemContent={(_, user: ChatHistoryUserFilterOptionItemType) => {
                const isChecked = checkIsSelectedUser(user.userUid)

                return (
                  <Box
                    display="flex"
                    alignItems="center"
                    padding={8}
                    boxSizing="border-box"
                    fontSize={14}
                    color={isChecked ? "#4791ff" : theme.palette.mode === "dark" ? "#c2c5cc" : "#2e3033"}
                    borderBottom="1px solid"
                    borderColor={theme.palette.mode === "dark" ? "#5f5f5fcc" : "#e6e6e6"}
                    sx={{ cursor: "pointer" }}
                    onClick={() => (isChecked ? handleUnSelectedUser(user) : handleSelectedUser(user))}
                  >
                    <EntityAvatar size={32} entity={user} flexShrink={0} />
                    <Box flexGrow={1} whiteSpace="nowrap" textOverflow="ellipsis" overflow="hidden" ml={6}>
                      {showUserTitle(user)}
                    </Box>
                    {/* 选中状态 */}
                    {isChecked && <CheckIcon style={{ marginLeft: "auto", flexShrink: 0 }} />}
                  </Box>
                )
              }}
            />
          </Box>
        </Dialog>
      )}
    </>
  )
}
