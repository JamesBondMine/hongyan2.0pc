import { useTranslation } from "react-i18next"

import { Button, Divider, UserDialog } from "~/components"
import { useGetUserById, useSendInvitation, useUnsetSendInvitationDialog } from "~/hooks"
import { getUserById, usePopupModel } from "~/StateManager"
import { Grid } from "~/system"
import { useCurrentRoleConfigById } from "~/websocket/hooks/useCurrentUserRoleConfig"

/**
 * 发送好友邀请对话框
 *
 * @returns 发送好友邀请对话框节点
 */
export const SendInvitationDialog: React.FC = () => {
  const { t } = useTranslation()

  const sendInvitationDialog = usePopupModel("sendInvitationDialog")
  const unsetSendInvitationDialog = useUnsetSendInvitationDialog()
  const sendInvitation = useSendInvitation()
  const { roleConfig: allowAddFriend } = useCurrentRoleConfigById("allowAddFriend")
  const user = useGetUserById(sendInvitationDialog?.id)

  if (!sendInvitationDialog) {
    return null
  }

  const { id, ...sendInvitationDialogProps } = sendInvitationDialog

  if (!user) {
    return null
  }

  return (
    <UserDialog
      user={user}
      actionNode={
        allowAddFriend?.configValue ? (
          <Grid container justifyContent="center" gap={20} pb={30}>
            <Button color="SECONDARY" onClick={unsetSendInvitationDialog}>
              {t("取消")}
            </Button>
            <Button color="PRIMARY" onClick={() => sendInvitation(user)}>
              {t("添加好友")}
            </Button>
          </Grid>
        ) : null
      }
      onClickAway={unsetSendInvitationDialog}
      {...sendInvitationDialogProps}
    >
      <Divider mb={0} />
    </UserDialog>
  )
}
