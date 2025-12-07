import React, { useCallback, useDeferredValue, useEffect, useMemo, useState } from "react"
import { useTranslation } from "react-i18next"
import { useSelector } from "react-redux"
import { Virtuoso } from "react-virtuoso"

import { Checkbox } from "~/components/Checkbox"
import { EntityCard, EntityCardProps } from "~/components/EntityCard"
import { NestedList } from "~/components/NestedList"
import { GroupingsMember, User } from "~/entities"
import { useFlashToast } from "~/hooks"
import { RootState } from "~/store"
import { Box, Grid } from "~/system"
import { EntityId, matchString } from "~/utils"

export type UserGroupType = {
  id: string
  text: string
  children: User[]
  length: number
  onLineLength: number
  ugOrder: number
  ugType: string
}

export type GroupListType = User & { isPrivateChat?: boolean }

export type SelectionUserGroup = {
  title: string
  data: UserGroupType[]
  selectedUserIds: EntityId[]
  searchValue: string
  formType?: number
  defaultSelected?: EntityId[]
  deluser?: User[]
  selectionDataChange(ids: (string | number)[]): void
}

const MemoedVirtuosoItem = React.memo((props: EntityCardProps) => {
  return (
    <Box px={20} py={5}>
      <EntityCard {...props} />
    </Box>
  )
})

export const SelectionUserGroup: React.FC<SelectionUserGroup> = ({
  title,
  data,
  selectedUserIds,
  formType,
  selectionDataChange,
  defaultSelected = [],
  deluser = [],
  searchValue,
}) => {
  const { t } = useTranslation()
  const { isPlatformMobile } = useSelector((state: RootState) => state.app)
  const flashToast = useFlashToast()
  const [expandedItems, setExpandedItems] = useState<string[]>(["recent_session"])

  const [allFilteredUsers, setAllFilteredUsers] = useState<boolean>(false)

  const filteredUsers = useMemo(() => {
    if (deluser.length) {
      const filterArr = deluser.filter(
        ({ nickname, username, remarks, name }) =>
          matchString(remarks, searchValue) ||
          matchString(nickname, searchValue) ||
          matchString(username, searchValue) ||
          matchString(name, searchValue),
      )

      return filterArr
    } else if (searchValue && !deluser.length) {
      const forData = processingUserData(data)
      const filterArr = forData.filter(
        ({ nickname, username, remarks }) =>
          matchString(remarks, searchValue) || matchString(nickname, searchValue) || matchString(username, searchValue),
      )

      return filterArr
    } else {
      return []
    }
  }, [deluser, searchValue, data])

  // 选中人员变更时判断是否选中分组
  useEffect(() => {
    if (deluser.length) {
      switchActiveDel()
    }
  }, [selectedUserIds])

  // 删除用户是否全选
  const switchActiveDel = () => {
    const status = deluser.length === selectedUserIds.length
    setAllFilteredUsers(status)
  }

  const handleItemClick = (itemId: string) => {
    if (expandedItems.includes(itemId)) {
      setExpandedItems(expandedItems.filter((id) => id !== itemId))
    } else {
      setExpandedItems([...expandedItems, itemId])
    }
  }

  const selectionGroupsList = useMemo(() => {
    const selectUserIdsSet: Set<EntityId> = new Set()
    const allSelectGroupIds: string[] = []
    selectedUserIds.forEach((id) => {
      selectUserIdsSet.add(id)
    })
    data.forEach((group) => {
      if (group.children.length) {
        if (group.children.every((child) => selectUserIdsSet.has(child.id))) {
          allSelectGroupIds.push(group.id)
        }
      }
    })

    return allSelectGroupIds
  }, [selectedUserIds, data])

  const selectUserGropps = (data: GroupingsMember, index: number, user?: User) => {
    if (!user) return

    if (defaultSelected?.includes(user?.id)) return

    if (deluser.length > 0) {
      const deluserIds = deluser.map((item) => item.id)

      if (!deluserIds.includes(user.id)) return
    }

    if (selectedUserIds.includes(user?.id)) {
      const arr = selectedUserIds.filter((item) => item !== user.id)

      selectionDataChange([...Array.from(new Set([...arr, ...defaultSelected]))])
    } else {
      // 群发助手不拦截
      if (formType === 1) {
        const newArr = [...Array.from(new Set([...selectedUserIds, user?.id]))]
        selectionDataChange([...newArr])
      } else {
        const status = handleTypeLogic()

        if (!status) return

        const num = formType === 3 ? 500 : 200
        const newNum = num + defaultSelected?.length
        const newArr = [...Array.from(new Set([...selectedUserIds, user?.id]))].slice(0, newNum)

        selectionDataChange([...newArr])
      }
    }
  }

  // 选择分组
  const selectItemGropps = useCallback(
    (data: GroupingsMember) => {
      if (selectionGroupsList.includes(data.id)) {
        if (data.children.length) {
          const childIdsSet: Set<EntityId> = new Set()
          data.children.forEach((child) => childIdsSet.add(child.id))
          const arrFilter = selectedUserIds.filter((item) => !childIdsSet.has(item))
          selectionDataChange([...Array.from(new Set([...arrFilter, ...defaultSelected]))])
        }
      } else {
        if (formType === 1) {
          const arr: EntityId[] = []
          data.children.forEach((item) => arr.push(item.id))
          const newArr = [...Array.from(new Set([...selectedUserIds, ...arr]))]
          selectionDataChange([...newArr])
        } else {
          const status = handleTypeLogic()

          if (!status) return

          const arr: EntityId[] = []
          data.children.forEach((item) => arr.push(item.id))
          const num = formType === 3 ? 500 : 200
          const newNum = num + defaultSelected?.length
          const newArr = [...Array.from(new Set([...selectedUserIds, ...arr]))].slice(0, newNum)
          selectionDataChange([...newArr])
        }
      }
    },
    [selectedUserIds, selectionGroupsList, defaultSelected, data],
  )
  // 点击查询后出来的group项
  const selectFilterUser = useCallback(() => {
    const status = allFilteredUsers ? false : true
    setAllFilteredUsers(status)

    if (status) {
      const arr = []
      for (let i = 0; i < filteredUsers.length; i++) {
        arr.push(filteredUsers[i].id)
      }
      selectionDataChange([...Array.from(new Set([...selectedUserIds, ...arr]))])
    } else {
      const arr: EntityId[] = []
      for (let i = 0; i < filteredUsers.length; i++) {
        arr.push(filteredUsers[i].id)
      }
      const filterArray = selectedUserIds.filter((item) => !arr.includes(item))
      selectionDataChange([...Array.from(new Set([...filterArray, ...defaultSelected]))])
    }
  }, [filteredUsers, selectedUserIds, defaultSelected])

  // 点击查询后出来的user项
  const selectItemFilterUser = useCallback(
    (user: User) => {
      if (selectedUserIds.includes(user?.id)) {
        const arr = selectedUserIds.filter((item) => item !== user.id)
        selectionDataChange([...Array.from(new Set([...arr, ...defaultSelected]))])
        setAllFilteredUsers(false)
      } else {
        const arr = []
        for (let i = 0; i < filteredUsers.length; i++) {
          arr.push(filteredUsers[i].id)
        }
        const status = arr.every((item) => [...Array.from(new Set([...selectedUserIds, user.id]))].includes(item))
        setAllFilteredUsers((prevState) => (prevState = status))

        selectionDataChange([...Array.from(new Set([...selectedUserIds, user.id]))])
      }
    },
    [filteredUsers, selectedUserIds, defaultSelected],
  )
  // 渲染分组列表
  const itemContentRenderer = (index: number) => {
    return (
      <NestedList
        key={data[index].id}
        formType={formType}
        defaultSelected={defaultSelected}
        data={data[index]}
        selectionGroupsList={selectionGroupsList}
        selectionUserIds={selectedUserIds}
        handleItemClick={handleItemClick}
        selectUserGropps={selectUserGropps}
        selectItemGropps={selectItemGropps}
        onContextMenu={() => {}}
        expandedItems={expandedItems}
      />
    )
  }

  // 渲染搜索列表
  const itemFilterContentRenderer = useCallback(
    (_index: number, user: User) => (
      <MemoedVirtuosoItem
        key={user.id}
        entity={user}
        avatarNodeProps={{ size: 28 }}
        centerGridProps={{ justifyContent: "center" }}
        sx={{ cursor: "pointer" }}
        onClick={() => selectItemFilterUser(user)}
        cardAddonNode={
          <Checkbox
            checked={selectedUserIds.includes(user.id) || defaultSelected.includes(user.id)}
            disabled={defaultSelected.includes(user.id)}
          />
        }
      />
    ),
    [defaultSelected, filteredUsers, selectedUserIds],
  )
  // 处理用户数据
  function processingUserData(data: UserGroupType[]): GroupListType[] {
    const arr = []
    for (let i = 0; i < data.length; i++) {
      // 过滤会话类型
      if (data[i]?.id !== "recent_session" && data[i].children) {
        if (data[i].children.length > 0) {
          arr.push(data[i].children)
        }
      }
    }
    const newArr = arr.flat()
    const forDataObj: Record<EntityId, GroupListType> = {}
    for (let i = 0; i < newArr.length; i++) {
      const { id } = newArr[i]

      if (!forDataObj[id]) forDataObj[id] = newArr[i]
    }

    return Object.values(forDataObj)
  }

  function handleTypeLogic(): boolean {
    const userDifferenceValue = selectedUserIds.length - defaultSelected.length
    const num = formType === 3 ? 500 : 200

    if (userDifferenceValue >= num) {
      flashToast(`${t("最多可拉取")} ${num} ${t("人")}`)

      return false
    } else {
      return true
    }
  }

  return (
    <>
      {!searchValue && !deluser.length ? (
        // 全部数据
        <Box flexGrow={1} overflow={"auto"}>
          <Virtuoso totalCount={data.length} data={data} itemContent={itemContentRenderer} />
        </Box>
      ) : (
        // 搜索或删除数据
        <>
          <Grid
            container
            flexShrink={0}
            alignItems="center"
            justifyContent="space-between"
            height={40}
            display="flex"
            pl={20}
            pr={20}
            mt={isPlatformMobile ? 10 : 0}
            color="common.foreground"
            bgcolor="usersSelectionModal.background"
            typography="common"
            boxShadow="inset 0 -0.5px 0 #00000015"
          >
            <Grid>{title}</Grid>
            {filteredUsers.length > 0 && (
              <Grid display="flex" onClick={selectFilterUser} justifyContent="end">
                {t("全选")}
                <Checkbox ml={10} checked={allFilteredUsers} />
              </Grid>
            )}
          </Grid>
          <Grid container flexGrow={1} flexWrap="nowrap" flexDirection="column" sx={{ overflowY: "auto" }}>
            {filteredUsers.length > 0 ? (
              <Virtuoso fixedItemHeight={38} data={filteredUsers} itemContent={itemFilterContentRenderer} />
            ) : (
              <Grid textAlign="center" fontSize={14} py={20}>
                {t("用户选择对话框搜索为空提示")}
              </Grid>
            )}
          </Grid>
        </>
      )}
    </>
  )
}
