import { Dispatch, SetStateAction, useCallback, useRef } from "react"
import { useTranslation } from "react-i18next"

import { EntityCard } from "~/components"
import type { EntityIdPopup, User } from "~/entities"
import {
  useGeometry,
  useIsFriend,
  useRawJumpToTheConversation,
  useSendInvitation,
  useStopPropagation,
  useUnsetUsersSearchResultIds,
} from "~/hooks"
import { CONVERSATION_TYPE } from "~/proto"
import { popupModule, setFriendProfileDialog, setSendInvitationDialog } from "~/StateManager"

import { ReactComponent as FriendAddIcon } from "./assets/icon-friend-add.svg"
import { ReactComponent as ProfileChatIcon } from "./assets/icon-profile-chat.svg"

/**
 * 搜索用户结果列表项目属性，可传入 Grid 的属性
 */
export type SearchUserResultListItemProps = {
  // 用户 entity
  user: User
  setValue: Dispatch<SetStateAction<string>>
}

/**
 * 搜索用户结果列表项目
 *
 * @param props 搜索用户结果列表项目属性
 * @returns 搜索用户结果列表项目节点
 */
export const SearchUserResultListItem: React.FC<SearchUserResultListItemProps> = ({ user, setValue }) => {
  const { t } = useTranslation()
  const sendInvitation = useSendInvitation()
  const cardRef = useRef<HTMLDivElement>(null)
  const cardGeometry = useGeometry(cardRef)

  const isFriend = useIsFriend()

  const onCardClick = useCallback(() => {
    if (!cardGeometry) {
      return
    }

    const { left: anchorX, top: anchorY } = cardGeometry
    const dialog: EntityIdPopup = {
      id: user.id,
      anchorX,
      anchorY,
      offsetX: -10,
      placementX: "LEFT",
      placementY: "BOTTOM",
    }

    popupModule.dispatch(setFriendProfileDialog(dialog))
  }, [cardGeometry, user, isFriend])
  const onCardClickWithoutPropagation = useStopPropagation(onCardClick)
  const jumpToTheConversation = useRawJumpToTheConversation()

  const unsetUsersSearchResultIds = useUnsetUsersSearchResultIds()

  return (
    <EntityCard
      ref={cardRef}
      p={16}
      gap={10}
      entity={user}
      content={`${t("账号")}: ${user.username}`}
      cardAddonNode={
        isFriend(user.id) ? (
          <ProfileChatIcon
            onClick={(e) => {
              e.stopPropagation()
              unsetUsersSearchResultIds()
              setValue("")
              jumpToTheConversation({ targetId: user.id, type: CONVERSATION_TYPE.FRIEND })
            }}
          />
        ) : (
          <FriendAddIcon
            onClick={(e) => {
              e.stopPropagation()
              sendInvitation(user)
            }}
          />
        )
      }
      onClick={onCardClickWithoutPropagation}
      sx={{ cursor: "pointer" }}
    />
  )
}
