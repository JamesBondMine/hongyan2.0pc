import { t } from "i18next"
import { Dispatch, SetStateAction, useEffect, useRef } from "react"
import { VirtuosoHandle } from "react-virtuoso"

import { EntityCard, SingleLineEllipsisGrid } from "~/components"
import { VirtuosoList } from "~/components/virtuoso"
import { Group, Message, User } from "~/entities"
import { useGetUserDisplayName, useRawJumpToTheConversation } from "~/hooks"
import { CONVERSATION_TYPE } from "~/proto"
import { deleteStateConversationMessages, updateLocationMessage } from "~/StateManager"
import { Grid } from "~/system"
import { fetchGroup } from "~/thunks"
import { formatConversationDate, formatHighlightSearchKeyword } from "~/utils"
import { htmlEscape } from "~/utils/common"

import { GlobalSearchExpandAll } from "../GlobalSearchExpandAll"

import { ReactComponent as EmptyIcon } from "./assets/empty.svg"
import { chatRecordContentNode } from "./utils"

import { DEFAULT_SHOW_LIST_SIZE } from "."

type SearchResultProps = {
  activeKey: string
  searchValue: string
  virtuosoData: User[] | Group[] | { targetInfo?: User | Group; message?: Message }[]
  virtuosoExpand: { expand: boolean; setExpand: Dispatch<SetStateAction<boolean>> }
  allCount: number
  globalKeyWord?: string
  closeModal: () => void
}

const SearchResult = (props: SearchResultProps) => {
  const { activeKey, searchValue, virtuosoData, virtuosoExpand, allCount, globalKeyWord, closeModal } = props
  const virtuosoRef = useRef<VirtuosoHandle>(null)
  const getUserDisplayName = useGetUserDisplayName()

  const jumpToTheConversation = useRawJumpToTheConversation()

  // 点击联系人
  const onClickFriend = (friend: User) => {
    // 跳转到会话
    jumpToTheConversation({ targetId: friend.id, type: CONVERSATION_TYPE.FRIEND })
    closeModal()
  }

  // 点击群组
  const onClickGroup = (group: Group) => {
    // 更新群组信息
    fetchGroup(group.id)
    // 跳转到群组会话
    jumpToTheConversation({ targetId: group.id, type: CONVERSATION_TYPE.GROUP })
    closeModal()
  }

  // 点击聊天记录
  const onClickChatRecord = (message?: Message, targetInfo?: User | Group) => {
    if (!targetInfo || !message || !message.conversationType) return

    // 跳转到会话
    jumpToTheConversation({ targetId: targetInfo.id, type: message.conversationType })
    // 设置会话定位消息
    updateLocationMessage(message)
    // 清空会话内状态树消息
    deleteStateConversationMessages(message.conversationId)
    // 设置会话消息
    // updateConversationMessage(message.conversationId, { [message.id]: message })
    closeModal()
  }

  useEffect(() => {
    virtuosoRef.current?.scrollTo({ top: 0 })
  }, [activeKey])

  return (
    <Grid flex={1}>
      {!virtuosoData.length ? (
        <Grid height="100%" container mt={-30} flexDirection="column" justifyContent="center" alignItems="center">
          <EmptyIcon />
          {!!searchValue && (
            <Grid mt={20} fontSize={14} color="common.foreground">
              {t("换个关键词试试吧~")}
            </Grid>
          )}
        </Grid>
      ) : (
        <VirtuosoList
          ref={virtuosoRef}
          showScrollSeekPlaceholder
          scrollSeekPlaceholderHeight={55}
          data={virtuosoData}
          itemContent={(index, item) => {
            if (activeKey === "contacts") {
              const user = item as User
              const userTitle = getUserDisplayName(user)
              const userTitleHighLight = formatHighlightSearchKeyword({
                content: htmlEscape(userTitle),
                searchText: globalKeyWord,
              })

              return (
                <EntityCard
                  key={user.id}
                  entity={user}
                  titleNode={
                    <Grid
                      display="block"
                      typography="entityCardTitle"
                      color="entityCard.foregroundTitle"
                      overflow="hidden"
                      whiteSpace="nowrap"
                      textOverflow="ellipsis"
                      title={userTitle}
                      sx={{ fontWeight: 500 }}
                    >
                      <SingleLineEllipsisGrid dangerouslySetInnerHTML={{ __html: userTitleHighLight }} />
                    </Grid>
                  }
                  content={`${t("账号")}: ${user.username}`}
                  p={8}
                  sx={{ cursor: "pointer" }}
                  onClick={() => onClickFriend(user)}
                />
              )
            }

            if (activeKey === "groupChat") {
              const group = item as Group
              const groupName = group.name
              const groupTitleHighLight = formatHighlightSearchKeyword({
                content: htmlEscape(groupName),
                searchText: globalKeyWord,
              })

              return (
                <EntityCard
                  key={group.id}
                  entity={group}
                  titleNode={
                    <Grid
                      display="block"
                      typography="entityCardTitle"
                      color="entityCard.foregroundTitle"
                      overflow="hidden"
                      whiteSpace="nowrap"
                      textOverflow="ellipsis"
                      title={groupName}
                      sx={{ fontWeight: 500 }}
                    >
                      <SingleLineEllipsisGrid dangerouslySetInnerHTML={{ __html: groupTitleHighLight }} />
                    </Grid>
                  }
                  gap={12}
                  p={8}
                  fontWeight={500}
                  color="common.foreground"
                  sx={{ cursor: "pointer" }}
                  centerGridProps={{ justifyContent: "center" }}
                  onClick={() => onClickGroup(group)}
                />
              )
            }

            const chatRecord = item as { targetInfo?: User | Group; message?: Message }

            return (
              <EntityCard
                key={chatRecord.targetInfo?.id || index}
                entity={chatRecord.targetInfo}
                gap={12}
                p={8}
                fontWeight={500}
                titleAddonNode={
                  chatRecord.message?.timestamp && (
                    <Grid typography="entityCardContent" color="entityCard.foregroundContent">
                      {formatConversationDate(chatRecord.message.timestamp)}
                    </Grid>
                  )
                }
                contentNode={
                  <Grid typography="entityCardContent" color="entityCard.foregroundContent" container>
                    <SingleLineEllipsisGrid
                      dangerouslySetInnerHTML={{ __html: chatRecordContentNode(chatRecord.message, globalKeyWord) }}
                    />
                  </Grid>
                }
                color="common.foreground"
                sx={{ cursor: "pointer" }}
                centerGridProps={{ justifyContent: "space-between" }}
                onClick={() => onClickChatRecord(chatRecord.message, chatRecord.targetInfo)}
              />
            )
          }}
          components={{
            Footer: () => {
              if (virtuosoExpand.expand || allCount <= DEFAULT_SHOW_LIST_SIZE) return null

              return (
                <GlobalSearchExpandAll
                  entities={allCount}
                  onClick={() => {
                    virtuosoExpand.setExpand(true)
                  }}
                />
              )
            },
          }}
        />
      )}
    </Grid>
  )
}

export default SearchResult
