import { useKeyPress, useSet, useBoolean } from "ahooks"
import React, { useCallback, useEffect, useMemo, useState } from "react"
import { useTranslation } from "react-i18next"
import { Virtuoso } from "react-virtuoso"

import type { User, Group } from "~/entities"
import { useGetUserDisplayName } from "~/hooks"
import { Box, Grid } from "~/system"
import { EntityId, matchString } from "~/utils"

import { Button } from "./Button"
import { Checkbox } from "./Checkbox"
import { EntityCard, EntityCardProps } from "./EntityCard"
import { MembersGrid } from "./MembersGrid"
import { Modal } from "./Modal"
import { SearchInput } from "./SearchInput"

/**
 * 用户选择模态对话框属性，可传入除 children 外的 Modal 的属性
 */
export type GroupSendingSelectionModalProps = {
  // 标题
  title: string
  // 用户列表
  users: User[]
  // 群列表
  groups?: Group[]
  // 默认选中的用户
  defaultSelected?: EntityId[]
  // 最小选中用户熟练
  minimumSelectedUserCount?: number
  // 点击确定回调
  onConfirm(users: User[]): void
  // 点击取消回调
  onCancel(): void
} & Omit<React.ComponentProps<typeof Modal>, "children">

const MemoedVirtuosoItem = React.memo((props: EntityCardProps) => {
  return (
    <Box px={20} py={5}>
      <EntityCard {...props} />
    </Box>
  )
})

/**
 * 用户选择模态对话框
 *
 * @param props 用户选择模态对话框属性
 * @returns 用户选择模态对话框节点
 */
const GroupSendingSelectionSelection: React.FC<GroupSendingSelectionModalProps> = ({
  title,
  users,
  // groups,
  defaultSelected = [],
  minimumSelectedUserCount,
  onConfirm,
  onCancel,
  ...modalProps
}) => {
  // 初始化拉取后不再拉取数据
  // useLoadFriendsEffect()
  const { t } = useTranslation()
  const getUserDisplayName = useGetUserDisplayName()
  const [selectedUsersAllType, { toggle: selectedUsersAll, setTrue: setUsersTrue, setFalse: setUsersFalse }] =
    useBoolean(false)
  // const [selectedGroupsAllType, { toggle: selectedGroupsAll, setTrue: setGroupsTrue, setFalse: setGroupsFalse }] =
  //   useBoolean(false)
  useKeyPress("ESC", () => onCancel && onCancel())

  // 搜索框内的关键词
  // 好友
  const [usersValue, setUsersValue] = useState<string>("")
  const [usersAll, setUsersAll] = useState<string>("all")
  // 群组
  // const [groupsValue, setGroupsValue] = useState<string>("")
  // const [groupsAll, setGroupsAll] = useState<string>("all")

  // 好友列表
  const filteredUsers = useMemo<User[]>(() => {
    if (usersValue === "") {
      return users
    }

    return users.filter(
      ({ nickname, remarks, username, disableStatus }) =>
        (matchString(remarks, usersValue) || matchString(nickname, usersValue) || matchString(username, usersValue)) &&
        disableStatus !== 4,
    )
  }, [users, usersValue])

  // 群组
  // const filteredGroups = useMemo<Group[]>(() => {
  //   console.log(groups, "groupsValue")

  //   if (groupsValue === "") {
  //     return groups
  //   }

  //   return groups.filter(({ name }) => matchString(name, groupsValue))
  // }, [groups, groupsValue])

  const onChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setUsersValue(e.target.value)
  }, [])

  // 当前选中的用户
  const [selectedUserIds, { add: addUserId, remove: removeUserId }] = useSet<EntityId>([...defaultSelected])
  // const [selectedUserIds, setSelectedUserIds] = useState([...defaultSelected])
  const selectedUsers = users.filter(({ id }) => selectedUserIds.has(id))
  const everyFilter = useMemo(
    () =>
      filteredUsers.every((item) => {
        return selectedUserIds.has(item.id)
      }),
    [filteredUsers, selectedUserIds],
  )
  const selectUser = useCallback(
    (user: User | Group) => (e: React.UIEvent) => {
      e.stopPropagation()
      const { id } = user

      //默认选中置灰的好友，不进行操作
      if (!defaultSelected.includes(id)) {
        if (selectedUserIds.has(id)) {
          setUsersAll("notAll"), removeUserId(id), setUsersFalse()
        } else {
          everyFilter && setUsersTrue()
          addUserId(id)
        }
      }
    },
    [selectedUserIds, removeUserId, addUserId, filteredUsers, everyFilter],
  )
  const [onDrawerType, setOnDrawerType] = useState(false)
  function onDrawer() {
    setOnDrawerType(!onDrawerType)
  }

  // 用户网格删除用户
  const unSelect = useCallback(
    (userId: EntityId) => () => {
      setUsersAll("notAll")
      setUsersFalse()
      removeUserId(userId)
    },
    [removeUserId],
  )

  const selectedUsersWithoutDefaultSelected = useMemo(
    () => selectedUsers.filter(({ id }) => !defaultSelected.includes(id)),
    [defaultSelected, selectedUsers],
  )
  // 确认选择用户
  const onSelectConfirm = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation()
      onConfirm && onConfirm(selectedUsers)
    },
    [onConfirm, selectedUsers],
  )

  useEffect(() => {
    if (everyFilter && filteredUsers.length > 0) {
      setUsersAll("all")
      setUsersTrue()
    } else {
      setUsersAll("notAll")
      setUsersFalse()
    }
  }, [usersValue, selectedUserIds])
  // 好友全选
  useEffect(() => {
    const filter = filteredUsers.filter(({ id }) => !defaultSelected.includes(id))
    filter.forEach(({ id }) =>
      selectedUsersAllType && !defaultSelected.includes(id) ? addUserId(id) : removeUserId(id),
    )
  }, [selectedUsersAllType, usersAll])

  // 群全选
  // useEffect(() => {
  //   const filter = filteredUsers.filter(({ id }) => !defaultSelected.includes(id))
  //   usersAll !== "notAll" &&
  //     filter.forEach(({ id }) =>
  //       selectedGroupsAllType && !defaultSelected.includes(id) ? addUserId(id) : removeUserId(id),
  //     )
  // }, [selectedGroupsAllType, groupsAll])

  const itemContentRenderer = useCallback(
    (_index: number, user: User | Group) => (
      <MemoedVirtuosoItem
        key={user.id}
        entity={user}
        avatarNodeProps={{ size: 28 }}
        centerGridProps={{ justifyContent: "center" }}
        sx={{ cursor: "pointer" }}
        onClick={selectUser(user)}
        cardAddonNode={
          <Checkbox
            checked={selectedUserIds.has(user.id) || defaultSelected.includes(user.id)}
            disabled={defaultSelected.includes(user.id)}
          />
        }
      />
    ),
    [defaultSelected, selectUser, selectedUserIds],
  )

  return (
    <Modal width={560} height={420} placementX="CENTER" placementY="MIDDLE" display="flex" {...modalProps}>
      <Grid container flexShrink={0} flexDirection="column" flexWrap="nowrap" width={280}>
        <Grid container px={20} pt={16} pb={10}>
          <SearchInput placeholder={t("搜索占位符")} onChange={onChange} />
        </Grid>
        {/* 群组 */}
        {/* <Grid container flexWrap="nowrap" flexDirection="column" flexGrow={1}>
          <Grid
            container
            flexShrink={0}
            alignItems="center"
            justifyContent="space-between"
            height={40}
            display="flex"
            pl={20}
            pr={26}
            color="common.foreground"
            bgcolor="usersSelectionModal.background"
            typography="common"
            boxShadow="inset 0 -0.5px 0 #00000015"
          >
            <Grid
              sx={{
                cursor: "pointer",
              }}
              onClick={onDrawer}
            >
              选择群组
            </Grid>
            <Grid
              display="flex"
              onClick={() => {
                selectedGroupsAll()
                // @ts-ignore
                setUsersAll((prev: string) => {
                  prev === "all" ? "notAll" : prev
                })
              }}
            >
              {t("全选")}
              <Checkbox checked={selectedGroupsAllType} ml={10} />
            </Grid>
          </Grid>
          <Grid
            container
            flexGrow={1}
            flexWrap="nowrap"
            flexDirection="column"
            sx={{ overflowY: "auto" }}
            height={onDrawerType ? 280 : -1}
          >
            <Virtuoso fixedItemHeight={38} data={filteredGroups} itemContent={itemContentRenderer} />
          </Grid>
        </Grid> */}
        {/* 好友 */}
        <Grid container flexWrap="nowrap" flexDirection="column" flexGrow={1}>
          <Grid
            container
            flexShrink={0}
            alignItems="center"
            justifyContent="space-between"
            height={40}
            display="flex"
            pl={20}
            pr={26}
            color="common.foreground"
            bgcolor="usersSelectionModal.background"
            typography="common"
            boxShadow="inset 0 -0.5px 0 #00000015"
          >
            <Grid
              onClick={onDrawer}
              sx={{
                cursor: "pointer",
              }}
            >
              {title}
            </Grid>
            <Grid display="flex" onClick={selectedUsersAll}>
              {t("全选")}
              <Checkbox checked={selectedUsersAllType} ml={10} />
            </Grid>
          </Grid>
          <Grid
            container
            flexGrow={1}
            flexWrap="nowrap"
            flexDirection="column"
            sx={{ overflowY: "auto" }}
            height={!onDrawerType ? 280 : -1}
          >
            <Virtuoso fixedItemHeight={38} data={filteredUsers} itemContent={itemContentRenderer} />
          </Grid>
        </Grid>
      </Grid>
      <Grid
        container
        flexGrow={1}
        flexDirection="column"
        flexWrap="nowrap"
        borderLeft={1}
        borderColor="usersSelectionModal.border"
      >
        <Grid
          container
          flexShrink={0}
          alignItems="center"
          justifyContent="space-between"
          height={50}
          pl={19}
          pr={20}
          color="common.foreground"
          bgcolor="usersSelectionModal.background"
          typography="common"
        >
          {t("用户选择对话框已选择标题")}
          <Grid color="text.foreground" typography="smaller">
            {t(`选择人数格式化_${selectedUsers.length === 1 ? "单数" : "复数"}`, { count: selectedUsers.length })}
          </Grid>
        </Grid>
        <Grid flexGrow={1} px={20} pt={27} sx={{ overflowY: "auto" }}>
          <MembersGrid
            defaultSelected={defaultSelected}
            members={selectedUsers.map((user) => {
              const { id, avatar, disableStatus } = user

              return {
                disableStatus,
                id,
                avatar,
                title: getUserDisplayName(user),
              }
            })}
            gap={24}
            onDelete={unSelect}
          />
        </Grid>
        <Grid container justifyContent="flex-end" p={20} gap={20}>
          <Button
            color="SECONDARY"
            onClick={(e: React.MouseEvent) => {
              e.stopPropagation()
              onCancel()
            }}
          >
            {t("取消")}
          </Button>
          <Button
            color="PRIMARY"
            onClick={onSelectConfirm}
            disabled={
              minimumSelectedUserCount !== undefined &&
              selectedUsersWithoutDefaultSelected.length < minimumSelectedUserCount
            }
          >
            {t("确定")}
          </Button>
        </Grid>
      </Grid>
    </Modal>
  )
}
export const GroupSendingSelectionModal = React.memo(GroupSendingSelectionSelection)
