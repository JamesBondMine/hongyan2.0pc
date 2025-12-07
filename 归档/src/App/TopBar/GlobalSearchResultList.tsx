import { cloneDeep } from "lodash"
import { useCallback, useMemo, type CSSProperties } from "react"
import { useTranslation } from "react-i18next"
import { Virtuoso } from "react-virtuoso"

import { EntityCard, SingleLineEllipsisGrid } from "~/components"
import { Group, Message, User } from "~/entities"
import {
  useFetchGroup,
  useGlobalSearchResults,
  useRawJumpToTheConversation,
  useSliceData,
  useStopPropagation,
  useUnsetGlobalSearchResults,
} from "~/hooks"
import { CONVERSATION_TYPE } from "~/proto"
import { session } from "~/session"
import { deleteStateConversationMessages, updateLocationMessage } from "~/StateManager"
import { GlobalSearchResults } from "~/store"
import { Grid } from "~/system"
import {
  formatConversationDate,
  formatHighlightSearchKeyword,
  renderTextMessageContent,
  replaceEmojiMark,
} from "~/utils"
import { htmlEscape } from "~/utils/common"

import { GlobalSearchExpandAll } from "./GlobalSearchExpandAll"
import { GlobalSearchTitle } from "./GlobalSearchTitle"

// 列表默认展示长度
const DEFAULT_DATA_LENGTH = 5

/**
 * 全局搜索结果列表组件
 *
 * @returns 全局搜索结果列表组件
 */
export const GlobalSearchResultList: React.FC<GlobalSearchResults & { style?: CSSProperties }> = ({
  groups,
  chatRecords,
  friends,
  style,
}) => {
  const { t } = useTranslation()
  const jumpToTheConversation = useRawJumpToTheConversation()
  const unsetGlobalSearchResults = useUnsetGlobalSearchResults()
  const globalSearchResults = useGlobalSearchResults() || {}

  // 好友搜索结果
  const [friendData, { isExpandAll: isExpandFriendAll, expandAll: expandFriendAll }] = useSliceData(
    friends ?? [],
    DEFAULT_DATA_LENGTH,
  )
  // 虚拟滚动高度
  const friendVirtuosoHeight = useMemo(() => {
    if (!friends) return 0

    if (friends.length <= DEFAULT_DATA_LENGTH) return friends.length * 55

    return DEFAULT_DATA_LENGTH * 55 + 30
  }, [friends])
  // 点击好友
  const onClickFriend = useCallback(
    (friend: User) => () => {
      // 跳转到会话
      jumpToTheConversation({ targetId: friend.id, type: CONVERSATION_TYPE.FRIEND })
      // 关闭搜索结果
      unsetGlobalSearchResults()
    },
    [jumpToTheConversation, unsetGlobalSearchResults],
  )
  // 展开好友全部
  const onClickFriendExpandAll = useStopPropagation(() => expandFriendAll())

  // 群聊搜索结果
  const [groupData, { isExpandAll: isExpandGroupAll, expandAll: expandGroupAll }] = useSliceData(
    groups ?? [],
    DEFAULT_DATA_LENGTH,
  )
  // 虚拟滚动高度
  const groupVirtuosoHeight = useMemo(() => {
    if (!groups) return 0

    if (groups.length <= DEFAULT_DATA_LENGTH) return groups.length * 55

    return DEFAULT_DATA_LENGTH * 55 + 30
  }, [groups])
  // 点击群组
  const fetchGroup = useFetchGroup()
  const onClickGroup = useCallback(
    (group: Group) => () => {
      // 更新群组信息
      fetchGroup(group.id)
      // 跳转到群组会话
      jumpToTheConversation({ targetId: group.id, type: CONVERSATION_TYPE.GROUP })
      // 关闭搜索结果
      unsetGlobalSearchResults()
    },
    [fetchGroup, jumpToTheConversation, unsetGlobalSearchResults],
  )
  // 展开群组全部
  const onClickGroupExpandAll = useStopPropagation(() => expandGroupAll())

  // 聊天记录搜索结果
  const [chatRecordData, { isExpandAll: isExpandChatRecordAll, expandAll: expandChatRecordAll }] = useSliceData(
    chatRecords ?? [],
    DEFAULT_DATA_LENGTH,
  )
  // 聊天记录消息展示
  const chatRecordContentNode = (message?: Message) => {
    if (!message) return ""

    let contentNode = ""
    switch (message.type) {
      case "TEXT":
        contentNode = message.body.translate || message.body.content
        break
      case "AT":
        contentNode = renderTextMessageContent({
          content: message.body.translate || message.body.content,
          atRecord: message.body.atRecord,
          plainMapper: replaceEmojiMark,
        }).join("")
        break
      case "FILE":
        contentNode = message.body.name
        break
    }

    // 消息内容替换高亮
    const highLightContent = formatHighlightSearchKeyword({
      content: contentNode,
      searchText: globalSearchResults.keyword,
    })

    // 群聊以及非当前用户发送时，显示发送者
    if (message.conversationType === CONVERSATION_TYPE.GROUP && message.fromUserId !== session.userId) {
      let nickname = message.nick || message.senderName

      if (nickname) {
        nickname = htmlEscape(nickname)
      }

      return `${nickname}: ${highLightContent}`
    }

    return highLightContent
  }
  // 虚拟滚动高度
  const chatRecordVirtuosoHeight = useMemo(() => {
    if (!chatRecords) return 0

    if (chatRecords.length <= DEFAULT_DATA_LENGTH) return chatRecords.length * 55

    return DEFAULT_DATA_LENGTH * 55 + 30
  }, [chatRecords])
  // 点击聊天记录
  const onClickChatRecord = useCallback(
    (message?: Message, targetInfo?: User | Group) => () => {
      if (!targetInfo || !message || !message.conversationType) return

      // 跳转到会话
      jumpToTheConversation({ targetId: targetInfo.id, type: message.conversationType })
      // 设置会话定位消息
      updateLocationMessage(cloneDeep(message))
      // 清空会话内状态树消息
      deleteStateConversationMessages(message.conversationId)
      // 设置会话消息
      // updateConversationMessage(message.conversationId, { [message.id]: message })
      // 关闭搜索结果
      unsetGlobalSearchResults()
    },
    [jumpToTheConversation, unsetGlobalSearchResults],
  )
  // 展开聊天记录全部
  const onClickChatRecordExpandAll = useStopPropagation(() => expandChatRecordAll())

  return (
    <Grid
      container
      flexDirection="column"
      flexWrap="nowrap"
      maxHeight={526}
      px={16}
      py={20}
      gap={10}
      sx={{
        overflowY: "auto",
        ...style,
      }}
    >
      {friends && (
        <>
          <GlobalSearchTitle title={t("全局搜索联系人响应结果标题")} />
          <Virtuoso
            data={friendData}
            defaultItemHeight={55}
            increaseViewportBy={200}
            itemContent={(index, user) => (
              <EntityCard
                key={user.id}
                entity={user}
                content={`${t("账号")}: ${user.username}`}
                py={8}
                sx={{ cursor: "pointer" }}
                onClick={onClickFriend(user)}
              />
            )}
            components={{
              Footer: () => {
                if (isExpandFriendAll || friends.length <= DEFAULT_DATA_LENGTH) return null

                return <GlobalSearchExpandAll entities={friends.length} onClick={onClickFriendExpandAll} />
              },
            }}
            style={{ height: friendVirtuosoHeight, flexShrink: 0 }}
          />
        </>
      )}
      {groups && (
        <>
          <GlobalSearchTitle title={t("全局搜索群组响应结果标题")} />
          <Virtuoso
            data={groupData}
            defaultItemHeight={55}
            increaseViewportBy={200}
            itemContent={(index, group) => (
              <EntityCard
                key={group.id}
                entity={group}
                gap={12}
                py={8}
                fontWeight={500}
                color="common.foreground"
                sx={{ cursor: "pointer" }}
                centerGridProps={{ justifyContent: "center" }}
                onClick={onClickGroup(group)}
              />
            )}
            components={{
              Footer: () => {
                if (isExpandGroupAll || groups.length <= DEFAULT_DATA_LENGTH) return null

                return <GlobalSearchExpandAll entities={groups.length} onClick={onClickGroupExpandAll} />
              },
            }}
            style={{ height: groupVirtuosoHeight, flexShrink: 0 }}
          />
        </>
      )}
      {chatRecords && (
        <>
          <GlobalSearchTitle title={t("全局搜索聊天记录响应结果标题")} />
          <Virtuoso
            data={chatRecordData}
            defaultItemHeight={55}
            increaseViewportBy={200}
            itemContent={(index, charRecord) => (
              <EntityCard
                key={charRecord.targetInfo?.id || index}
                entity={charRecord.targetInfo}
                gap={12}
                py={8}
                fontWeight={500}
                titleAddonNode={
                  charRecord.message?.timestamp && (
                    <Grid typography="entityCardContent" color="entityCard.foregroundContent">
                      {formatConversationDate(charRecord.message.timestamp)}
                    </Grid>
                  )
                }
                contentNode={
                  <Grid typography="entityCardContent" color="entityCard.foregroundContent" container>
                    <SingleLineEllipsisGrid
                      dangerouslySetInnerHTML={{ __html: chatRecordContentNode(charRecord.message) }}
                    />
                  </Grid>
                }
                color="common.foreground"
                sx={{ cursor: "pointer" }}
                centerGridProps={{ justifyContent: "space-between" }}
                onClick={onClickChatRecord(charRecord.message, charRecord.targetInfo)}
              />
            )}
            components={{
              Footer: () => {
                if (isExpandChatRecordAll || chatRecords.length <= DEFAULT_DATA_LENGTH) return null

                return <GlobalSearchExpandAll entities={chatRecords.length} onClick={onClickChatRecordExpandAll} />
              },
            }}
            style={{ height: chatRecordVirtuosoHeight, flexShrink: 0 }}
          />
        </>
      )}
    </Grid>
  )
}
