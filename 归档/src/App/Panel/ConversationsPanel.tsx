import React, { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { useParams } from "react-router"
import { Virtuoso, VirtuosoHandle } from "react-virtuoso"

import { Conversation } from "~/entities"
import { useDetailedConversations } from "~/hooks"
import type { PopupAnchor } from "~/system"
import { Box } from "~/system"
import { generateOverflow } from "~/utils"
import { isZiDebugConversations } from "~/utils/debug"

import { ConversationListTabs } from "./ConversationListTabs"
import { MemoedConversationsPanelCard } from "./ConversationsPanelCard"
import { useConversationsViewEffect } from "./hooks"
import { MemodStickeToTopedConversations } from "./StickToTopedConversations"
export enum ConversationListStatus {
  ALL = "ALL",
  UNREAD = "UNREAD",
}
/**
 * 会话面版
 *
 * @returns 会话面版节点
 */
export const ConversationsPanel: React.FC = React.memo(() => {
  // const counter = useRef(0)

  useConversationsViewEffect()
  const routeParams = useParams()
  const currentConversationId = `${routeParams.type?.toUpperCase()}-${routeParams.id}`

  // 当前会话列表显示状态
  const [currentListStatus, setCurrentListStatus] = useState<ConversationListStatus>(ConversationListStatus.ALL)

  const [anchor, setAnchor] = useState<PopupAnchor | undefined>()
  const virtuosoRef = useRef<VirtuosoHandle>(null)
  const isAutoScrollTo = useRef(true)

  // 会话详情和当前会话
  const { detailedConversations, topConversations, getConversations } = useDetailedConversations(currentListStatus)

  // const { currentConversationId } = useAppStore()
  // console.log("conversations", conversations)
  // console.log("detailedConversations", detailedConversations)
  // console.log("currentListStatus", currentListStatus)

  // 将 currentConversationId 保存在 ref 中，避免将其放入 itemContentRenderer 的依赖数组
  // const currentConversationIdRef = useRef(currentConversationId)
  // currentConversationIdRef.current = currentConversationId

  // 调试：追踪 detailedConversations 数组引用变化
  const _prevDetailedConversationsRef = useRef<any>()
  useEffect(() => {
    if (isZiDebugConversations() && _prevDetailedConversationsRef.current !== detailedConversations) {
      console.log("ConversationsPanel: detailedConversations ref changed", {
        prevLength: _prevDetailedConversationsRef.current?.length,
        newLength: detailedConversations?.length,
      })
    }

    _prevDetailedConversationsRef.current = detailedConversations
  }, [detailedConversations])

  // 使用 useCallback 缓存点击处理函数
  const onClickConversationsPanelCard = useCallback(() => {
    // 点击会话单项，不进行自动滚动操作
    isAutoScrollTo.current = false
  }, [])

  // 使用 useCallback 缓存渲染函数
  const itemContentRenderer = useCallback(
    (index: number, detailedConversation: Conversation) => {
      return (
        <MemoedConversationsPanelCard
          key={detailedConversation.id}
          detailedConversation={detailedConversation}
          // 通过 isSelected 控制选中状态（使用 ref 避免将 currentConversationId 放入依赖）
          isSelected={currentConversationId === detailedConversation.id}
          onAnchorChange={setAnchor}
          onClick={onClickConversationsPanelCard}
        />
      )
    },
    [onClickConversationsPanelCard, currentConversationId],
  )

  // 使用 useCallback 缓存底部触发函数
  const atBottomStateChange = useCallback(
    (index: number) => {
      if (detailedConversations.length) {
        const lastConversation = detailedConversations[index]
        // console.log("会话列表即将触底，开始获取下一页", index, lastConversation)
        getConversations({ size: 20, time: lastConversation.latestMessageTimestamp })
      }
    },
    [detailedConversations, getConversations],
  )

  // 使用 useCallback 缓存状态切换函数
  const taggedStatus = useCallback(
    (key: ConversationListStatus) => {
      if (key === currentListStatus) return

      switch (key) {
        case ConversationListStatus.ALL: {
          getConversations({ isTop: true })
          getConversations({ size: 50, isAllUnread: undefined }, true, true)
          setCurrentListStatus(key)

          break
        }
        case ConversationListStatus.UNREAD: {
          getConversations({ isTop: true })

          getConversations({ size: 50, isAllUnread: true }, true, true).then((result?: Conversation[]) => {
            if (result?.length) {
              setCurrentListStatus(key)
            }
          })

          break
        }
        default: {
          return
        }
      }
    },
    [currentListStatus, getConversations],
  )

  // 优化滚动逻辑
  useEffect(() => {
    // 非手动点击会话列表，自动跳转至指定位置
    if (!routeParams.id) return

    if (isAutoScrollTo.current && detailedConversations.length) {
      const index = detailedConversations.findIndex((item) => item.targetId === routeParams.id)

      if (index > -1) {
        // 使用 requestAnimationFrame 确保在下一帧执行
        // 自动滚动到指定索引
        requestAnimationFrame(() => {
          virtuosoRef.current?.scrollToIndex({
            index,
            align: "center",
          })
        })
      }
    } else {
      isAutoScrollTo.current = true
    }
  }, [routeParams.id])

  // 使用 useMemo 缓存样式对象
  const virtuosoStyle = useMemo(
    () => ({
      marginTop: 16,
      ...generateOverflow(anchor),
      flex: 1,
    }),
    [anchor],
  )

  return (
    <Box sx={{ height: "100%", display: "flex", flexDirection: "column" }}>
      <ConversationListTabs listStatus={currentListStatus} taggerListStatus={taggedStatus} />
      <MemodStickeToTopedConversations topConversationList={topConversations} />
      <Virtuoso
        ref={virtuosoRef}
        data={detailedConversations}
        style={virtuosoStyle}
        itemContent={itemContentRenderer}
        defaultItemHeight={71}
        // 降低 overscan 以避免大量可见外的项被频繁渲染
        overscan={120}
        endReached={atBottomStateChange}
      />
    </Box>
  )
})

ConversationsPanel.displayName = "ConversationsPanel"
