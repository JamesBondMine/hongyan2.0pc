import { useRequest } from "ahooks"
import React from "react"
import { useTranslation } from "react-i18next"

import { MenuItem, Switch } from "~/components"
import { Group } from "~/entities"
import { useFlashToast } from "~/hooks"
import { groups } from "~/services"
import { Grid } from "~/system"
import { isShowErrorMessage } from "~/utils/service"

type GroupPrivateProps = {
  group: Group
}
export const GroupPrivate: React.FC<GroupPrivateProps> = ({ group }) => {
  const { t } = useTranslation()
  const flashToast = useFlashToast()

  // 群私密
  const { loading: groupPrivateRunLoading, run: groupPrivateRun } = useRequest(groups.toggleGroupPrivate, {
    manual: true,
    // 成功以后服务端会推送消息，不用做过多操作
    onError: (error: any) => {
      if (isShowErrorMessage(error)) {
        flashToast(error.message)
      }
    },
  })
  /* 群私密 */
  const onGroupPrivateChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (!group) {
      return
    }

    groupPrivateRun(group.id, event.target.checked)
  }

  if (group.currentUserRole === "MEMBER") {
    return null
  }

  return (
    <MenuItem>
      <Grid container justifyContent="space-between" alignItems="center">
        <Grid color="common.foreground" typography="common">
          <Grid color="common.foreground" typography="common">
            {t("群私密")}
          </Grid>
          <Grid typography="smaller" color="chatSideBar.secondColor" mt={5}>
            {t("开启后成员无法查看其他成员资料")}
          </Grid>
        </Grid>

        <Switch
          onChange={onGroupPrivateChange}
          checked={group.isPrivateChat ?? false}
          disabled={groupPrivateRunLoading}
        />
      </Grid>
    </MenuItem>
  )
}
