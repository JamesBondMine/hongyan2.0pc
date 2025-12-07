import { EntityId } from "@reduxjs/toolkit"
import { useDebounceFn } from "ahooks"
import React, { useEffect, useMemo, useRef, useState } from "react"
import { useTranslation } from "react-i18next"
import { Virtuoso, VirtuosoHandle } from "react-virtuoso"

import { GroupMemberElement, SearchInput, SideBarProps } from "~/components"
import { Conversation, IGroupChatMember } from "~/entities"
import { useGetAllGroupMembers, useStopPropagation, useUnsetFriendProfileDialog } from "~/hooks"
import { bizClient } from "~/services/java/clients"
import { findAllForbid } from "~/services/java/groups"
import { session } from "~/session"
import { groupModule, updateMembers } from "~/StateManager"
import { Box } from "~/system"
import { getMemberSort, getRoleName } from "~/utils"

/**
 * 群聊成员侧边栏属性，可传入除 children 外侧边栏的属性
 */
export type GroupMembersSideBarProps = {
  currentConversation: Conversation
  groupId: EntityId
  // groupMembers?: {
  //   currentUserMember?: GroupMember
  //   members: GroupMember[]
  // }
  groupOnlineMemberIds: string[]
  // 点击返回回调
  onBackClick(): void
} & Omit<SideBarProps, "children">

/**
 * 群聊成员侧边栏
 *
 * @param props 群聊成员侧边栏属性
 * @returns 群聊成员侧边栏节点
 */
export const GroupMembersSideBar: React.FC<GroupMembersSideBarProps> = ({
  currentConversation,
  groupId,
  groupOnlineMemberIds,
  onBackClick,
  // groupMembers,
}) => {
  const { t } = useTranslation()
  // const currentConversation = useCurrentConversation()
  const membersSideBar = useRef<VirtuosoHandle>(null)
  // 打开 group sidebar 的时候必然是在当前会话中，所以 groupid 不需要从外部传入
  // const rawGetGroupMembers = useRawGetGroupMembers()
  // const getGroupMembers = useMemo(
  //   () => currentConversation && rawGetGroupMembers(currentConversation.targetId),
  //   [currentConversation, rawGetGroupMembers],
  // )
  const currentConversationId = useMemo(() => currentConversation.id, [currentConversation])
  const rawGetGroupMembers = useGetAllGroupMembers(currentConversationId)
  const groupMembers = useMemo(() => {
    if (!rawGetGroupMembers) return

    return {
      currentUserMember: rawGetGroupMembers.find((member) => member.id === session.userId),
      members: getMemberSort(
        rawGetGroupMembers.map((member) => ({
          ...member,
          onlineStatus: groupOnlineMemberIds.includes(String(member.userId)),
        })),
      ),
    }
  }, [rawGetGroupMembers, groupOnlineMemberIds])

  // 搜索框内的关键词
  // const [searchContent, setSearchContent] = useState("")

  // const members = useMemo(() => {
  //   if (searchContent && groupMembers?.members) {
  //     return searchGroupMembers(searchContent, groupMembers.members)
  //   }

  //   return groupMembers?.members || []
  // }, [groupMembers, searchContent])

  // const deferredQuery = useDeferredValue(members)

  // function onChangeSearch(e: React.ChangeEvent<HTMLInputElement>) {
  //   const keyword = e.currentTarget.value.toLocaleLowerCase()
  //   setSearchContent(keyword)
  // }

  /**
   * 返回时添加stopPropagation,防止关闭下层
   */
  const unsetFriendProfileDialog = useUnsetFriendProfileDialog()
  const onBackClickWithStopPropagation = useStopPropagation(() => {
    onBackClick()
    unsetFriendProfileDialog()
  })
  // 注释reason: 此段代码影响到了 [移交群主的事件回调弹窗,此代码存在时, 移交群主的弹窗,随便点击哪里都直接关掉了,不能获取取消确定的按钮回调事件]
  // useEffect(() => {
  //   const handleClickOutside = (event: MouseEvent) => {
  //     const target = event.target as Node
  //     if (membersSideBar.current && !membersSideBar.current.contains(target)) {
  //       onClickAway()
  //     }
  //   }
  //   document.addEventListener("click", handleClickOutside, true)

  //   return () => {
  //     document.removeEventListener("click", handleClickOutside, true)
  //   }
  // }, [onClickAway])

  // 搜索框内的关键词
  const [searchContent, setSearchContent] = useState("")
  // 是否搜索状态
  const [isSearch, setIsSearch] = useState(false)
  // 防抖搜索
  const { run: handleChangeSearchDebounce } = useDebounceFn((value) => setSearchContent(value), { wait: 500 })
  // 搜索分页页码
  const [searchPageNumber, setSearchPageNumber] = useState(1)
  // 搜索数据是否加载完毕
  const [searchIsFinished, setSearchIsFinished] = useState(false)
  // 搜索群成员列表
  const [searchMemberList, setSearchMemberList] = useState<IGroupChatMember[]>()

  // 重置搜索数据
  const handleRefresh = () => {
    if (searchPageNumber > 1) {
      membersSideBar.current?.scrollToIndex({
        index: 0,
        align: "start",
      })
    }

    setSearchIsFinished(false)
    setSearchPageNumber(1)
    loadSearchGroupMembers(1)
  }

  // 加载更多
  const handleLoadMore = () => {
    if (searchIsFinished) return

    setSearchPageNumber(searchPageNumber + 1)
    loadSearchGroupMembers(searchPageNumber + 1, searchIsFinished)
  }

  // 搜索数据分页加载
  const loadSearchGroupMembers = async (searchPageNumber: number, isFinished = false) => {
    if (isFinished) return

    const pageSize = 50

    try {
      const { items: searchMembers } = await bizClient.groupMember.searchGroupMembers(
        String(currentConversation.targetId),
        searchContent,
        searchPageNumber,
      )

      let newSearchMembers: IGroupChatMember[] = getMemberSort(
        searchMembers.map((member) => ({
          id: member.userUid,
          userId: member.userUid,
          groupId: member.groupId,
          username: member.title,
          nickname: member.title,
          avatar: member.userAvatar,
          title: member.title,
          muted: member.muted,
          role: getRoleName(member.role),
          roleId: member.roleId,
          onlineStatus: groupOnlineMemberIds.includes(String(member.userUid)),
        })),
      )

      if (!searchMembers || !searchMembers.length || searchMembers.length < pageSize) {
        setSearchIsFinished(true)
      }

      if (searchPageNumber !== 1 && searchMemberList && searchMemberList.length) {
        newSearchMembers = [...searchMemberList, ...newSearchMembers]
      }

      // 设置列表数据
      setSearchMemberList(newSearchMembers)
    } catch (error) {
      console.log(error)
    }
  }

  // 群成员列表数据
  const members = useMemo(() => {
    if (!isSearch) return groupMembers?.members || []

    if (!searchMemberList || !searchMemberList.length) return []

    return searchMemberList
  }, [isSearch, searchMemberList, groupMembers?.members])

  // 群成员数据变更时，合并覆盖搜索数据
  useEffect(() => {
    if (isSearch && groupMembers?.members && searchMemberList) {
      const membersAllObj = groupMembers?.members.reduce((resObj, item) => {
        resObj[item.id] = item

        return resObj
      }, {} as Record<string, IGroupChatMember>)

      const newSearchMembers = getMemberSort(
        searchMemberList.map((item) => ({
          ...item,
          ...membersAllObj[item.id],
          onlineStatus: groupOnlineMemberIds.includes(String(item.userId)),
        })),
      )

      // 设置列表数据
      setSearchMemberList(newSearchMembers)
    }
  }, [groupMembers?.members, groupOnlineMemberIds])

  // 搜索框数据变化时，查询数据
  useEffect(() => {
    if (searchContent === "") {
      setIsSearch(false)

      return
    }

    setIsSearch(true)
    handleRefresh()
  }, [searchContent])

  // 处理禁言群成员
  const disposedMutedMember = (members: IGroupChatMember[]) => {
    findAllForbid(groupId).then((res) => {
      if (res.length > 0) return

      // 只处理禁言为空的数据，禁言数据入群以及操作时，已经实时更新
      const mutedMemberIds = members.filter((member) => member.muted).map((member) => member.userId)

      if (!mutedMemberIds || !mutedMemberIds.length) return

      groupModule.dispatch(
        updateMembers(groupId, {
          memberIds: mutedMemberIds,
          properties: { muted: false },
        }),
      )
    })
  }

  // 初始化更新禁言信息
  useEffect(() => {
    if (!groupMembers || groupMembers.currentUserMember?.role === "MEMBER" || !groupMembers.members.length) return

    disposedMutedMember(groupMembers.members)
  }, [groupMembers])

  return (
    <Box height="100%" sx={{ display: "flex", flexDirection: "column" }}>
      <Box flexShrink={0} zIndex={99} paddingTop={16} paddingBottom={16}>
        <SearchInput
          placeholder={t("群成员搜索占位符")}
          onChange={(e) => handleChangeSearchDebounce(e.currentTarget.value.toLocaleLowerCase())}
        />
      </Box>
      <Box id="group-members-list" flex={1} sx={{ overflowY: "auto" }}>
        <Virtuoso
          ref={membersSideBar}
          data={members}
          endReached={handleLoadMore}
          increaseViewportBy={300}
          itemContent={(index, member) => (
            <GroupMemberElement
              index={index}
              key={`group-member-${member.id}`}
              entity={member}
              currentUserMember={groupMembers?.currentUserMember}
              groupId={groupId}
              isGroupOwner={groupMembers?.currentUserMember?.role === "OWNER"}
            />
          )}
        />
      </Box>
    </Box>
  )
}
