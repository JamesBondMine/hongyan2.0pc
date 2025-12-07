import React, { MouseEventHandler, useCallback, useMemo } from "react"

import { EntityAvatar } from "~/components"
import { isDefaultFriend } from "~/constant"
import { Conversation } from "~/entities"
import { useFetchGroup, useSwitchConversation } from "~/hooks"
import { CONVERSATION_TYPE } from "~/proto"
import { loadUser } from "~/StateManager"

import { StickToTopedConversationGrid } from "./StickToTopedConversationGrid"

export type StickToTopedRenderedConversationsProps = {
  detailedConversation: Conversation
  selected: boolean
  onContextMenu(detailedConversation: Conversation): MouseEventHandler<HTMLDivElement>
}

/**
 * 渲染置顶的对话框组件
 *
 * @component
 * @param {StickToTopedRenderedConversationsProps} props - 组件的属性
 * @returns {JSX.Element} 置顶的对话框组件
 */
export const StickToTopedRenderedConversations: React.FC<StickToTopedRenderedConversationsProps> = React.memo(
  ({ detailedConversation, selected, onContextMenu }) => {
    const { id, type, targetId } = detailedConversation

    const switchConversation = useSwitchConversation()
    const fetchGroup = useFetchGroup()
    const onGridClick = useCallback(() => {
      switchConversation(detailedConversation.id)

      if (detailedConversation.type === CONVERSATION_TYPE.GROUP) {
        fetchGroup(targetId)
      } else if (detailedConversation.type === CONVERSATION_TYPE.FRIEND && !isDefaultFriend(id as string)) {
        loadUser({ id: targetId, withFriend: true })
      }
    }, [switchConversation, detailedConversation])

    const title = useMemo(() => {
      return detailedConversation.remarks || detailedConversation.name
    }, [detailedConversation])

    return (
      <>
        <StickToTopedConversationGrid
          selected={selected}
          key={id}
          title={title}
          avatarNode={
            <EntityAvatar entity={detailedConversation} type={type} size={36} whetherDisplayOnlineStatus={false} />
          }
          onClick={onGridClick}
          onContextMenu={onContextMenu(detailedConversation)}
        />
      </>
    )
  },
)
