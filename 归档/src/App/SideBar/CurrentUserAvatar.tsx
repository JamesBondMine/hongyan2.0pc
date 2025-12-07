import { FC, useCallback, useRef, useState } from "react"

import { EntityAvatar } from "~/components"
import { useCurrentUser, useGeometry } from "~/hooks"
import { Grid, PopupAnchor } from "~/system"

import { UserMenu } from "./UserMenu"

/**
 * 当前用户头像
 *
 * @returns 当前用户头像节点
 */
export const CurrentUserAvatar: FC = () => {
  const user = useCurrentUser()
  const avatarRef = useRef<HTMLDivElement>(null)
  const avatarGeometry = useGeometry(avatarRef)
  const [userMenuAnchor, setUserMenuAnchor] = useState<PopupAnchor>()
  const handleShowAvatarModal = useCallback(() => {
    if (userMenuAnchor || !avatarGeometry) {
      return
    }

    const { right: anchorX, top: anchorY } = avatarGeometry
    requestAnimationFrame(() => setUserMenuAnchor({ anchorX, anchorY }))
  }, [userMenuAnchor, avatarGeometry])

  return (
    <Grid container alignItems="center" justifyContent="center" height={54}>
      <EntityAvatar
        ref={avatarRef}
        entity={user}
        size={32}
        sx={{ cursor: "pointer" }}
        onMouseEnter={handleShowAvatarModal}
        onClick={handleShowAvatarModal}
      />
      <UserMenu anchor={userMenuAnchor} setAnchor={setUserMenuAnchor} />
    </Grid>
  )
}
