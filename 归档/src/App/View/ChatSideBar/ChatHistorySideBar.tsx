import { concat } from "lodash"
import { ChangeEvent, useCallback, useEffect, useMemo, useState } from "react"
import { useTranslation } from "react-i18next"

import emptyChatImageDark from "~/App/View/assets/image-empty-chat-dark.svg?url"
import emptyChatImageLight from "~/App/View/assets/image-empty-chat-light.svg?url"
import { SearchInput, SideModal } from "~/components"
import { MobileActionTitle } from "~/components/MobileActionTitle"
import { DEFAULT_PAGESIZE } from "~/constant"
import { Conversation, Message } from "~/entities"
import { useGetAllGroupMembers, useGetUserById } from "~/hooks"
import { CONVERSATION_TYPE } from "~/proto"
import { session } from "~/session"
import { Box, styled } from "~/system"
import { useTheme } from "~/theme"
import { getMessagesByKeywordWithPage, MessageType } from "~/utils"

import { EmptyImage } from "../EmptyImage"

import { ChatHistoryList } from "./ChatHistorySidebar/ChatHistoryList"
import {
  ChatHistoryUserFilterMultiple,
  ChatHistoryUserFilterOptionItemType,
} from "./ChatHistorySidebar/ChatHistoryUserFilterMultiple"

// tab 切换单个选项
const TabItemBox = styled(Box)(({ theme }) => ({
  position: "relative",
  fontSize: 14,
  paddingBlock: 14,
  color: theme.palette.mode === "dark" ? "#c2c5cc" : "#2e3033",
  cursor: "pointer",
  "&.active": {
    color: "#4791ff",
    "&::after": {
      content: '""',
      position: "absolute",
      left: 0,
      right: 0,
      bottom: 2,
      width: "100%",
      height: 2,
      borderRadius: "4px 4px 0 0",
      backgroundColor: "#4791ff",
    },
  },
}))

// 搜索类型
export enum ChatHistorySearchTypeEnum {
  TEXT = "text",
  MEDIA = "media",
  FILE = "file",
}

// 切换类型
type TableItemType = {
  id: ChatHistorySearchTypeEnum
  content: string
}

type TableListType = TableItemType[]

/**
 * 聊天记录侧边栏属性
 */
export type ChatHistorySideBarPropsType = {
  // 当前会话
  currentConversation: Conversation
  // 是否允许筛选用户
  isShowFilterUser?: boolean
  // 点击返回回调
  onClickBack: (event?: React.MouseEvent<SVGSVGElement, MouseEvent>) => void
}

/**
 * 聊天记录侧边栏
 * @returns 聊天记录侧边栏节点
 */
export function ChatHistorySideBar(props: ChatHistorySideBarPropsType) {
  const { t } = useTranslation()
  const { theme } = useTheme()
  // 切换tab
  const tabList: TableListType = [
    { id: ChatHistorySearchTypeEnum.TEXT, content: t("消息") },
    { id: ChatHistorySearchTypeEnum.MEDIA, content: t("照片/视频") },
    { id: ChatHistorySearchTypeEnum.FILE, content: t("文件") },
  ]
  const { currentConversation, isShowFilterUser = true, onClickBack } = props
  // 是否展示搜索用户
  const showFilterUserStatus = useMemo(() => isShowFilterUser, [])
  // 搜索类型
  const [searchType, setSearchType] = useState<ChatHistorySearchTypeEnum>(ChatHistorySearchTypeEnum.TEXT)
  // 搜索框内的关键词
  const [searchContent, setSearchContent] = useState<Record<string, string>>({})
  // 选择筛选用户
  const [selectedFilterUsers, setSelectedFilterUsers] = useState<Record<string, ChatHistoryUserFilterOptionItemType[]>>(
    {},
  )
  // 搜索分页
  const [searchPageNum, setSearchPageNum] = useState(1)
  // 搜索结果是否加载完毕
  const [searchIsFinished, setSearchIsFinished] = useState(false)
  // 当前页码数据是否加载完毕
  const [currentPageIsLoading, setCurrentPageIsLoading] = useState(false)
  // 搜索结果
  const [searchList, setSearchList] = useState<Message[]>([])
  // 所有群成员信息
  const groupMembers = useGetAllGroupMembers(currentConversation.id)
  // 获取好友信息
  const friendId = currentConversation.type === CONVERSATION_TYPE.FRIEND ? currentConversation.targetId : undefined
  const friendInfo = useGetUserById(friendId)
  // 筛选用户
  const filterUserList = useMemo(() => {
    // 不展示筛选用户，不需要计算用户信息
    if (!showFilterUserStatus) return

    // 单聊显示当前用户和好友信息
    if (currentConversation.type === CONVERSATION_TYPE.FRIEND) {
      if (!friendInfo) {
        return [
          {
            id: session.userId,
            userUid: session.userId,
            avatar: session.avatar,
            nickname: session.username,
            username: session.username,
          },
        ]
      }

      return [
        {
          id: String(friendInfo.id),
          userUid: String(friendInfo.id),
          avatar: friendInfo.avatar,
          nickname: friendInfo.nickname,
          username: friendInfo.username,
          remarks: friendInfo.remarks,
        },
        {
          id: session.userId,
          userUid: session.userId,
          avatar: session.avatar,
          nickname: session.username,
          username: session.username,
        },
      ]
    }

    if (!groupMembers || !groupMembers.length) return []

    return groupMembers.map((member) => ({
      id: String(member.userId),
      userUid: String(member.userId),
      avatar: member.avatar,
      nickname: member.nickname,
      username: member.username,
      remarks: member.remarks,
    }))
  }, [currentConversation, groupMembers, friendInfo, showFilterUserStatus])

  // 切换搜索类型/搜索关键词/筛选用户 变化时，更新搜索条件
  const searchParams = useMemo(() => {
    // 搜索类型
    let searchMessageNames: MessageType[] = []
    switch (searchType) {
      case ChatHistorySearchTypeEnum.MEDIA:
        searchMessageNames = [MessageType.IMAGE, MessageType.VIDEO]
        break
      case ChatHistorySearchTypeEnum.FILE:
        searchMessageNames = [MessageType.FILE]
        break
      case ChatHistorySearchTypeEnum.TEXT:
      default:
        searchMessageNames = [MessageType.TEXT, MessageType.AT]
        break
    }
    // 搜索关键词
    const searchKeyword = searchContent[searchType] || ""
    // 选中筛选用户
    const searchSender = selectedFilterUsers[searchType] || []
    const searchSenderIds = searchSender.length > 0 ? searchSender.map((user) => user.userUid) : undefined

    return {
      conversation: currentConversation,
      keyword: searchKeyword,
      messageNames: searchMessageNames,
      senderIds: searchSenderIds,
    }
  }, [currentConversation, searchContent, searchType, selectedFilterUsers])

  // 切换搜索类型
  const handleChangeSearchType = (searchType: ChatHistorySearchTypeEnum) => {
    setSearchType(searchType)
    setSearchPageNum(1)
    setSearchList([])
  }

  // 触发搜索
  const handleChangeSearch = useCallback(
    (e: ChangeEvent<HTMLInputElement>) => {
      const searchKeyword = e.currentTarget.value.toLocaleLowerCase()
      setSearchContent((preSearchContent) => {
        return { ...preSearchContent, [searchType]: searchKeyword }
      })
    },
    [searchType],
  )

  // 获取搜索消息分页数据
  const getSearchMessagePaging = ({
    conversation,
    keyword,
    messageNames,
    pageNum,
    senderIds,
  }: {
    conversation: Conversation
    keyword: string
    messageNames: MessageType[]
    pageNum: number
    senderIds?: string[]
  }) => {
    const searchWhere: Record<string, any> = { conversationId: conversation.id, type: messageNames }

    if (senderIds && senderIds.length > 0) {
      searchWhere["fromUserId"] = senderIds
    }

    // 搜索数据
    getMessagesByKeywordWithPage({
      pageNum,
      pageSize: DEFAULT_PAGESIZE,
      where: searchWhere,
      searchValue: keyword,
    }).then((res) => {
      if (res && res.length < DEFAULT_PAGESIZE) {
        setSearchIsFinished(true)
      }

      setCurrentPageIsLoading(false)
      setSearchList((preList) => concat(preList, res || []))
    })
  }

  // 搜索条件变化时，重置页码数
  useEffect(() => {
    setSearchList([])
    setSearchPageNum(1)
  }, [searchParams])

  // 页码变化时，加载内容
  useEffect(() => {
    const { messageNames, keyword, senderIds } = searchParams

    // 搜索消息，并且关键词为空时，不展示数据
    if (messageNames.includes(MessageType.TEXT) && !keyword && !senderIds?.length) return

    // 搜索分页数据
    getSearchMessagePaging({
      ...searchParams,
      pageNum: searchPageNum,
    })
  }, [searchPageNum, searchParams])

  return (
    <SideModal
      header={<MobileActionTitle title={t("查看聊天记录")} onBack={onClickBack} isShowBack />}
      style={{ position: "absolute", height: "100%", right: 0, top: 0 }}
    >
      <Box display="flex" flexGrow={1} flexDirection="column" height="100%">
        {/* 切换搜索类型 */}
        <Box
          display="flex"
          flexShrink={0}
          height={48}
          justifyContent="space-evenly"
          alignItems="flex-end"
          borderBottom="1px solid"
          borderColor={theme.palette.mode === "dark" ? "#1F2123" : "#E6E6E6"}
        >
          {tabList.map((tabItem) => (
            <TabItemBox
              key={tabItem.id}
              className={searchType === tabItem.id ? "active" : ""}
              onClick={() => handleChangeSearchType(tabItem.id)}
            >
              {tabItem.content}
            </TabItemBox>
          ))}
        </Box>
        {/* 聊天记录搜索 */}
        {searchType !== ChatHistorySearchTypeEnum.MEDIA && (
          <Box flexShrink={0} px={10} pt={8} boxSizing="border-box">
            <SearchInput
              placeholder={t("聊天记录搜索占位符")}
              onChange={handleChangeSearch}
              value={searchContent[searchType] || ""}
            />
          </Box>
        )}
        {/* 聊天记录用户筛选 */}
        {filterUserList && (
          <Box flexShrink={0} px={10} pt={8} boxSizing="border-box">
            <ChatHistoryUserFilterMultiple
              filterUserList={filterUserList}
              searchType={searchType}
              selectedFilterUsers={selectedFilterUsers}
              setSelectedFilterUsers={setSelectedFilterUsers}
            />
          </Box>
        )}
        {/* 聊天记录列表 */}
        <Box flexGrow={1} maxHeight="calc(100% - 100px)" px={10} pt={8} mb={10} boxSizing="border-box">
          {/* 列表数据 */}
          {searchList.length > 0 && (
            <ChatHistoryList
              messageList={searchList}
              searchType={searchType}
              searchContent={searchContent}
              searchIsFinished={searchIsFinished}
              setSearchPageNum={setSearchPageNum}
              setCurrentPageIsLoading={setCurrentPageIsLoading}
              currentPageIsLoading={currentPageIsLoading}
            />
          )}
          {/* 暂无数据 */}
          {!searchList.length && (
            <Box display="flex" flexGrow={1} height="100%" justifyContent="center">
              <EmptyImage lightSrc={emptyChatImageLight} darkSrc={emptyChatImageDark} translationKey={"暂无内容"} />
            </Box>
          )}
        </Box>
      </Box>
    </SideModal>
  )
}
