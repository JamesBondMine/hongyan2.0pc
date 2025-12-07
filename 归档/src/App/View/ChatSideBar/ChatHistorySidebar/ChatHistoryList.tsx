import { isNil, throttle } from "lodash"
import { Dispatch, SetStateAction, useEffect, useRef } from "react"

import { VirtuosoList } from "~/components/virtuoso"
import { ImageMessageType, Message, VideoMessageType } from "~/entities"
import { Box } from "~/system"

import { ChatHistorySearchTypeEnum } from "../ChatHistorySideBar"

import { ChatHistoryItemFileNode } from "./ChatHistoryItemFileNode"
import { ChatHistoryItemMediaNode } from "./ChatHistoryItemMediaNode"
import { ChatHistoryItemTextNode } from "./ChatHistoryItemTextNode"

/**
 * 搜索消息列表节点属性
 */
export type ChatHistoryListPropsType = {
  messageList: Message[]
  // 搜索类型
  searchType: ChatHistorySearchTypeEnum
  // 搜索关键词
  searchContent: Record<string, string>
  // 搜索结果是否加载完毕
  searchIsFinished: boolean
  // 当前页码数据是否加载完毕
  currentPageIsLoading: boolean
  // 设置当前页码数据是否加载中
  setCurrentPageIsLoading: Dispatch<SetStateAction<boolean>>
  // 设置分页页码数
  setSearchPageNum: Dispatch<SetStateAction<number>>
}

/**
 * 搜索消息列表节点
 */
export function ChatHistoryList(props: ChatHistoryListPropsType) {
  const {
    messageList,
    searchType,
    searchContent,
    searchIsFinished,
    currentPageIsLoading,
    setCurrentPageIsLoading,
    setSearchPageNum,
  } = props
  const scrollDivRef = useRef<Element>(null)

  // 触发加载下一页
  const handleLoadMore = () => {
    if (searchIsFinished || currentPageIsLoading) return

    setCurrentPageIsLoading(true)
    setSearchPageNum((prevPageNum) => prevPageNum + 1)
  }

  // 触发滚动
  const handleScroll = () => {
    const { current } = scrollDivRef

    if (isNil(current)) return

    if (current.scrollTop + 50 >= current.scrollHeight - current.clientHeight) {
      // 执行滚动到底部的操作
      handleLoadMore()
    }
  }

  // 监听滚动
  useEffect(() => {
    const { current } = scrollDivRef
    const handleThrottleScroll = throttle(handleScroll, 100)

    if (!isNil(current)) {
      current.addEventListener("scroll", handleThrottleScroll)

      return () => {
        current.removeEventListener("scroll", handleThrottleScroll)
      }
    }
  }, [searchIsFinished])

  // 媒体消息
  if (searchType === ChatHistorySearchTypeEnum.MEDIA) {
    return (
      <Box
        ref={scrollDivRef}
        display="flex"
        flexWrap="wrap"
        gap={8}
        height="100%"
        alignContent="flex-start"
        overflow="auto"
      >
        {messageList.map((message) => {
          return <ChatHistoryItemMediaNode key={message.id} message={message as ImageMessageType | VideoMessageType} />
        })}
      </Box>
    )
  }

  // 文件消息
  if (searchType === ChatHistorySearchTypeEnum.FILE) {
    return (
      <VirtuosoList
        showScrollSeekPlaceholder
        scrollSeekPlaceholderHeight={69}
        scrollSeekPlaceholderStyle={{ padding: 8 }}
        data={messageList}
        itemContent={(index, message) => (
          <ChatHistoryItemFileNode key={message.id} message={message} searchContent={searchContent[searchType]} />
        )}
        endReached={handleLoadMore}
        increaseViewportBy={200}
      />
    )
  }

  // 非媒体消息 或 文件消息
  return (
    <VirtuosoList
      showScrollSeekPlaceholder
      scrollSeekPlaceholderHeight={58}
      scrollSeekPlaceholderStyle={{ padding: 8 }}
      data={messageList}
      itemContent={(index, message) => (
        <ChatHistoryItemTextNode key={message.id} message={message} searchContent={searchContent[searchType]} />
      )}
      endReached={handleLoadMore}
      increaseViewportBy={200}
    />
  )
}
