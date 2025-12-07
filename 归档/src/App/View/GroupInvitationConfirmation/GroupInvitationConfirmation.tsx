import { useRequest } from "ahooks"
import React from "react"
import { useTranslation } from "react-i18next"

import { MenuItem, Switch } from "~/components"
import { Group } from "~/entities"
import { useFlashToast } from "~/hooks"
import { groups } from "~/services"
import { groupModule, updateGroup } from "~/StateManager"
import { Grid } from "~/system"
import { isShowErrorMessage } from "~/utils/service"

type GroupInvitationConfirmationProps = {
  group: Group
}

export const GroupInvitationConfirmation: React.FC<GroupInvitationConfirmationProps> = ({ group }) => {
  const { t } = useTranslation()
  const flashToast = useFlashToast()

  // 群邀请确认
  const { loading: groupInvitationConfirmationRunLoading, run: groupInvitationConfirmationRun } = useRequest(
    groups.toggleGroupInvitation,
    {
      manual: true,
      onSuccess: (data, params) => {
        group && groupModule.dispatch(updateGroup(group.id, { isNeedVerify: params[1] as boolean }))
      },
      onError: (error: any) => {
        if (isShowErrorMessage(error)) {
          flashToast(error.message)
        }
      },
    },
  )
  /* 群邀请确认 */
  const onGroupInvitationConfirmationChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (!group) return

    groupInvitationConfirmationRun(group.id, event.target.checked)
  }

  if (group.currentUserRole === "MEMBER") return null

  return (
    <MenuItem>
      <Grid container justifyContent="space-between" alignItems="center">
        <Grid color="common.foreground" typography="common">
          <Grid color="common.foreground" typography="common">
            {t("群邀请确认")}
          </Grid>
          <Grid typography="smaller" color="chatSideBar.secondColor" mt={5}>
            {t("启用后,成员邀请好友入群时需管理员确认才能入群")}
          </Grid>
        </Grid>

        <Switch
          onChange={onGroupInvitationConfirmationChange}
          checked={group.isNeedVerify ?? false}
          disabled={groupInvitationConfirmationRunLoading}
        />
      </Grid>
    </MenuItem>
  )
}
