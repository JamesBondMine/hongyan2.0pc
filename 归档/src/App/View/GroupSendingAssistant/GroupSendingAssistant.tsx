import { useRequest, useToggle } from "ahooks"
import { produce } from "immer"
import { cloneDeep, debounce, uniqBy } from "lodash"
import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from "react"
import { Virtuoso, VirtuosoHandle } from "react-virtuoso"

import { EmptyChatView } from "~/App/View/EmptyChatView"
import { AddNewGroupSendingAssistant } from "~/App/View/GroupSendingAssistant/AddNewGroupSendingAssistant"
import { GroupSendingFragment } from "~/App/View/GroupSendingAssistant/GroupSendingFragment/GroupSendingFragment"
import { GroupSendingUserDetailSidebar } from "~/App/View/GroupSendingAssistant/GroupSendingUserDetailSidebar/GroupSendingUserDetailSidebar"
import {
  GroupSendingAssistantProps,
  GroupSendingContextType,
  TypeOfUserListSideBar,
} from "~/App/View/GroupSendingAssistant/type"
import { DEFAULT_PAGINATION } from "~/constant"
import { useUpdateLatestGroupSendingMessage } from "~/hooks"
import { ConversationContext } from "~/Provider/ConversationProvider"
import { GroupSendingFragmentType } from "~/services/java/biz-sdk/type"
import { deleteHairMessage, getGroupHairMessageList } from "~/services/java/groupSending"
import { Grid } from "~/system"
import { useCurrentRoleConfigById } from "~/websocket/hooks/useCurrentUserRoleConfig"
export const GroupSendingContext = createContext<GroupSendingContextType | undefined>(undefined)

/**
 * 群发助手
 * @constructor
 */
export const GroupSendingAssistant: React.FC<GroupSendingAssistantProps> = ({
  visibleOfGroupSendingSidebar,
  closeGroupSendingSideBar,
  setVisibleOfAddGroupSendingSidebar,
}) => {
  const [currentRecord, setCurrentRecord] = useState<GroupSendingFragmentType>()
  const [visibleOfUserListSideBar, { set: setVisibleOfUserListSideBar }] = useToggle(false)
  const [typeOfUserListSideBar, setTypeOfUserListSideBar] = useState(TypeOfUserListSideBar.NORMAL)
  const { setConversationsMap, currentConversation } = useContext(ConversationContext)
  const updateLatestGroupSendingMessage = useUpdateLatestGroupSendingMessage()
  const { roleConfig: groupHairAssistant } = useCurrentRoleConfigById("groupHairAssistant")
  const loadAllData = useRef(false)
  const [list, setList] = useState<GroupSendingFragmentType[]>([])
  const [isScroll, setIsScroll] = useState(false)
  const [isToBottom, setIsToBottom] = useState(false)
  const listScrollRef = useRef<VirtuosoHandle>(null)
  const { run: getGroupHairMessageListRun } = useRequest(getGroupHairMessageList, {
    manual: true,
    debounceWait: 100,
    onSuccess: (result) => {
      const { records, current } = result
      setList(uniqBy(current === 1 ? [...list, ...records] : [...records, ...list], "id"))

      // 滚动到更多加载的第一条
      if (current !== 1) {
        listScrollRef.current?.scrollToIndex({ index: records.length, align: "end", behavior: "auto" })
      }

      if (records.length < runParams.pageSize) {
        // 已加载全部数据
        loadAllData.current = true
      }
    },
  })
  const [pageNumber, setPageNumber] = useState(1)

  const runParams = useMemo(() => ({ ...DEFAULT_PAGINATION, pageNumber }), [pageNumber])

  useEffect(() => {
    if (loadAllData.current) return

    getGroupHairMessageListRun(runParams)
  }, [runParams])

  useEffect(() => {
    if (listScrollRef && listScrollRef.current && isScroll) {
      listScrollRef.current.scrollToIndex({ index: list.length - 1, behavior: "smooth" })
    }
  }, [isScroll])
  const itemContentRenderer = (index: number, item: GroupSendingFragmentType) => (
    <GroupSendingFragment
      key={item.id}
      record={item}
      handleDelete={handleDelete}
      groupHairAssistant={Boolean(groupHairAssistant?.configValue)}
    />
  )

  const handleDelete = (record: GroupSendingFragmentType) => {
    deleteHairMessage(record.id).then(() => {
      setList(list.filter((item) => item.id !== record.id))
      const tempList = cloneDeep(list)
      for (let i = 0; i < tempList.length; i++) {
        const item = tempList[i]

        if (item.id === record.id) {
          if (i === tempList.length - 1) {
            setConversationsMap?.((prev) =>
              produce(prev, (draft) => {
                const conversationId = currentConversation?.id

                if (!conversationId || !draft?.[conversationId]) return

                if (tempList.length >= 2) {
                  const newMessage = {
                    ...tempList[i - 1],
                    body: JSON.parse(tempList[i - 1]?.body),
                  }
                  const newTimeStamp = new Date(newMessage.sendTime).getTime()
                  // @ts-ignore
                  draft[conversationId].message = newMessage
                  draft[conversationId].latestMessageTimestamp = newTimeStamp
                  updateLatestGroupSendingMessage({
                    timestamp: newTimeStamp,
                    body: newMessage.body,
                    mtype: newMessage.mtype,
                  })
                } else {
                  updateLatestGroupSendingMessage(undefined)
                }
              }),
            )
          }

          tempList.splice(i, 1)

          break
        }
      }
      setList(tempList)
    })
  }

  const handleRangeChanged = debounce(({ startIndex }: { startIndex: number }) => {
    // 到达底部,切换到下一页
    if (startIndex === 0 && !loadAllData.current) setPageNumber(pageNumber + 1)
  }, 100)

  const updateGroupSendingList = () => {
    getGroupHairMessageListRun({ ...runParams, pageNumber: 1 })
  }

  return (
    <Grid height={"100%"} bgcolor={"common.backgroundSelected"}>
      <GroupSendingContext.Provider
        value={{
          currentRecord,
          setCurrentRecord,
          visibleOfUserListSideBar,
          setVisibleOfUserListSideBar,
          typeOfUserListSideBar,
          setTypeOfUserListSideBar,
          visibleOfGroupSendingSidebar,
          setVisibleOfAddGroupSendingSidebar,
          updateGroupSendingList,
        }}
      >
        {list?.length ? (
          <Grid p={20} height={"100%"}>
            <Virtuoso
              ref={listScrollRef}
              data={list}
              initialTopMostItemIndex={list.length - 1}
              totalCount={list.length}
              itemContent={itemContentRenderer}
              rangeChanged={handleRangeChanged}
              increaseViewportBy={100}
              atBottomStateChange={(isAtBottom) => {
                setIsToBottom(isAtBottom)
              }}
              followOutput={(isAtBottom) => {
                console.log("跳转-自动", isAtBottom, isToBottom)

                // 当视图数据发送变动，当前不在底部，且 需要去往底部时
                if (!isAtBottom && isToBottom) {
                  return "smooth"
                }

                return !isAtBottom ? "smooth" : false
              }}
            />
          </Grid>
        ) : (
          <Grid container height="100%" bgcolor={"common.backgroundSelected"}>
            <EmptyChatView translationKey={"暂无内容"} bgcolor={"common.backgroundSelected"} />
          </Grid>
        )}
        {/* 查看列表 */}
        <GroupSendingUserDetailSidebar />
        {/* 群发助手 弹窗 */}
        <AddNewGroupSendingAssistant
          show={visibleOfGroupSendingSidebar}
          onClickAway={closeGroupSendingSideBar}
          setIsScroll={(val: boolean) => setIsScroll(val)}
        />
      </GroupSendingContext.Provider>
    </Grid>
  )
}
