import React from "react"

import type { User } from "~/entities"
import { useIsMobile, useUnsetFriendProfileDialog } from "~/hooks"
import { Grid } from "~/system"

import { Dialog } from "./Dialog"
import { UserInfoCard } from "./UserInfoCard"

/**
 * 用户对话框属性，可传入 Dialog 的属性
 */
export type UserDialogProps = {
  // 用户 entity
  user: User
  // 卡片附加节点
  cardAddonNode?: React.ReactNode
  // 操作节点
  actionNode?: React.ReactNode
} & Optional<React.ComponentProps<typeof Dialog>, "anchorX" | "anchorY">

/**
 * 用户对话框
 *
 * @param props 用户对话框属性
 * @returns 用户对话框节点
 */
export const UserDialog: React.FC<UserDialogProps> = React.memo(
  ({ user, actionNode, cardAddonNode, children, anchorX, anchorY, ...dialogProps }) => {
    const unsetFriendProfileDialog = useUnsetFriendProfileDialog()
    const isMobile = useIsMobile()

    return (
      <Dialog
        className="zero-user-dialog"
        anchorX={isMobile ? undefined : anchorX}
        anchorY={isMobile ? undefined : anchorY}
        placementX={isMobile ? "CENTER" : undefined}
        placementY={isMobile ? "MIDDLE" : undefined}
        width={isMobile ? "86%" : 300}
        maxWidth={300}
        zIndex={300}
        boxSizing="border-box"
        onClickAway={unsetFriendProfileDialog}
        overflow="none"
        {...dialogProps}
        offsetX={isMobile ? 0 : dialogProps.offsetX}
        offsetY={isMobile ? 0 : dialogProps.offsetY}
      >
        <Grid container flexDirection="column" px={isMobile ? 12 : 30} py={isMobile ? 12 : 20}>
          <UserInfoCard user={user} cardAddonNode={cardAddonNode} />
          {children}
        </Grid>
        {actionNode}
      </Dialog>
    )
  },
)
