import { useCallback, useRef, useState } from "react"

import { EntityCard, SimpleMenu } from "~/components"
import type { User } from "~/entities"
import { useFlashToast } from "~/hooks"
import { users } from "~/services"
import { updateBlockedUser, userModule } from "~/StateManager"
import { Grid, PopupAnchor } from "~/system"
import { EntityId, getGeometry } from "~/utils"
import { isShowErrorMessage } from "~/utils/service"

import { ReactComponent as IconVector } from "./assets/Vector.svg"

/**
 * 黑名单视图卡片属性
 */
export type BlockListViewCardProps = {
  // 用户 entity
  user: User
  // 移除黑名单
}

/**
 * 黑名单视图卡片
 *
 * @param props 是名单视图卡片属性
 * @returns 黑名单视图卡片节点
 */
export const BlockListViewCard: React.FC<BlockListViewCardProps> = ({ user }) => {
  const [contextMenuAnchor, setContextMenuAnchor] = useState<PopupAnchor>()

  const cardRef = useRef<HTMLDivElement>(null)
  const onContextMenu = useCallback(() => {
    const avatarGeometry = getGeometry(cardRef, ".zero-card-avatar .zero-entity-avatar")

    if (avatarGeometry) {
      const { right: anchorX, bottom: anchorY } = avatarGeometry
      requestAnimationFrame(() => setContextMenuAnchor({ anchorX, anchorY }))
    }
  }, [])

  const flashToast = useFlashToast()
  const onRemoveClick = useCallback(
    (userId: EntityId) => async () => {
      try {
        await users.addOrRemoveFromBlockList(userId as string, false)
        userModule.dispatch(updateBlockedUser({ id: user.id, user, blocked: false }))
      } catch (error: any) {
        if (isShowErrorMessage(error)) {
          flashToast(error.message)
        }
      }
    },
    [flashToast],
  )

  return (
    <>
      <Grid container justifyContent="space-between" alignItems="center">
        <EntityCard
          ref={cardRef}
          entity={user}
          gap={12}
          fontWeight={500}
          color="common.foreground"
          sx={{ cursor: "pointer" }}
          centerGridProps={{ justifyContent: "center" }}
          // onContextMenu={onContextMenu}
          maxWidth={200}
        />
        <IconVector style={{ cursor: "pointer" }} onClick={onRemoveClick(user.id)} />
      </Grid>

      <SimpleMenu
        translationKey="移除黑名单"
        anchor={contextMenuAnchor}
        setAnchor={setContextMenuAnchor}
        onClick={onRemoveClick(user.id)}
      />
    </>
  )
}
