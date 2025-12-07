import { useSize, useToggle } from "ahooks"
import React, { useCallback, useMemo, useRef, useState } from "react"
import { useTranslation } from "react-i18next"

import { SimpleMenu } from "~/components"
import type { Conversation } from "~/entities"
import { useCurrentConversation } from "~/hooks"
import { useStickToTop } from "~/hooks/useStickToTop"
import { Box, Grid, PopupAnchor } from "~/system"

import { ReactComponent as ExpandStickToTopedConversationsIcon } from "./assets/icon-expand-stick-to-toped-conversations.svg"
import { StickToTopedConversationGrid } from "./StickToTopedConversationGrid"
import { StickToTopedRenderedConversations } from "./StickToTopedRenderedConversations"

export const GRID_COUNT_TO_ROW_OVERFLOW = 4

/**
 * 置顶会话组件。
 *
 * 这个组件用于显示已置顶的会话，并提供一些交互功能，如展开/折叠、取消置顶等。
 *
 * @component
 */
export const StickeToTopedConversations = (props: { topConversationList: Conversation[] }) => {
  const { topConversationList } = props
  const { t } = useTranslation()
  const currentConversation = useCurrentConversation()
  const selectedConversation = useRef<Conversation | undefined>()
  const [contextMenuAnchor, setContextMenuAnchor] = useState<PopupAnchor>()

  const stickToConversationsWrap = useRef<HTMLDivElement>(null)
  const size = useSize(stickToConversationsWrap)

  const [stickedConversationsExpanded, { toggle: onToggleExpandStickedConversationsClick }] = useToggle(false)

  // 筛选所有置顶会话
  const stickToToppedDetailedConversations = useMemo(() => {
    const filteredConversations = [...topConversationList]

    // 根据 pinnedTime 属性进行排序
    filteredConversations.sort((a: Conversation, b: Conversation) => {
      const aTime = Number(a.pinnedTime)
      const bTime = Number(b.pinnedTime)

      // 若参数出现异常，将a放在b后
      if (aTime && bTime) {
        return aTime - bTime
      } else {
        return 1
      }
    })

    return filteredConversations
  }, [topConversationList])

  const onContextMenu = useCallback(
    (detailedConversation: Conversation) => (e: React.MouseEvent) => {
      // e.preventDefault()
      // e.stopPropagation()
      const { pageX, pageY } = e
      selectedConversation.current = detailedConversation
      requestAnimationFrame(() =>
        setContextMenuAnchor({
          anchorX: pageX,
          anchorY: pageY,
        }),
      )
    },
    [setContextMenuAnchor],
  )

  const onContextMenuClickAway = useCallback(() => {
    selectedConversation.current = undefined
    setContextMenuAnchor(undefined)
  }, [selectedConversation])

  const stickToTop = useStickToTop(selectedConversation?.current)
  const onUnStickToTopClick = useCallback(() => {
    void stickToTop(false)
  }, [stickToTop])

  if (stickToToppedDetailedConversations.length === 0) {
    return <Box />
  }

  const count = size?.width ? Math.floor((size.width - 24) / 54) - 1 : GRID_COUNT_TO_ROW_OVERFLOW

  return (
    <Grid
      ref={stickToConversationsWrap}
      container
      p={16}
      pb={0}
      gap={20}
      maxHeight={238}
      overflow="hidden"
      sx={{
        "&:hover": {
          overflow: "auto",
        },
      }}
    >
      {stickToToppedDetailedConversations
        .map((detailedConversation) => {
          return (
            <StickToTopedRenderedConversations
              key={detailedConversation.id}
              detailedConversation={detailedConversation}
              selected={
                currentConversation?.id === detailedConversation.id ||
                selectedConversation.current?.id === detailedConversation.id
              }
              onContextMenu={onContextMenu}
            />
          )
        })
        .slice(0, stickedConversationsExpanded ? stickToToppedDetailedConversations.length : count)}

      {stickToToppedDetailedConversations.length > count && (
        <StickToTopedConversationGrid
          title={!stickedConversationsExpanded ? t("展开") : t("折叠")}
          avatarNode={
            <Grid width={36} height={36}>
              <ExpandStickToTopedConversationsIcon
                style={{
                  transform: `rotateX(${stickedConversationsExpanded ? 180 : 0}deg)`,
                }}
              />
            </Grid>
          }
          onClick={onToggleExpandStickedConversationsClick}
        />
      )}
      <SimpleMenu
        translationKey="取消置顶"
        anchor={contextMenuAnchor}
        setAnchor={setContextMenuAnchor}
        onClick={onUnStickToTopClick}
        onClickAway={onContextMenuClickAway}
      />
    </Grid>
  )
}

export const MemodStickeToTopedConversations = React.memo(StickeToTopedConversations)
