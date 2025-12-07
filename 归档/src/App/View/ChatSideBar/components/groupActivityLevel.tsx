import { useRequest } from "ahooks"
import React from "react"
import { useTranslation } from "react-i18next"

import { MenuItem, Switch } from "~/components"
import { GROUP_SWITCH_ENUM } from "~/constant"
import { Group } from "~/entities"
import { useFlashToast } from "~/hooks"
import { groups } from "~/services"
import { updateGroupInfo } from "~/StateManager"
import { Grid } from "~/system"
import { isShowErrorMessage } from "~/utils/service"

type GroupActivityLevelProps = {
  group: Group
}

// 群活跃等级开关
export const GroupActivityLevel: React.FC<GroupActivityLevelProps> = ({ group }) => {
  const { t } = useTranslation()
  const flashToast = useFlashToast()
  const { loading, run } = useRequest(groups.toggleGroupActivityLevelShow, {
    manual: true,
    onSuccess: (data, params) => {
      // 操作成功，更新本地数据
      if (data) {
        updateGroupInfo({
          groupId: group.id,
          properties: { isActiveEnabled: params[0].status ? GROUP_SWITCH_ENUM.OPEN : GROUP_SWITCH_ENUM.CLOSE },
        })
      }
    },
    onError: (error: any) => {
      if (isShowErrorMessage(error)) {
        flashToast(error.message)
      }
    },
  })

  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (!group) return

    run({ groupId: String(group.id), status: event.target.checked })
  }

  if (group.currentUserRole === "MEMBER") return null

  return (
    <MenuItem>
      <Grid container justifyContent="space-between" alignItems="center">
        <Grid color="common.foreground" typography="common">
          <Grid color="common.foreground" typography="common">
            {t("群活跃等级")}
          </Grid>
        </Grid>
        <Switch onChange={handleChange} checked={group.isActiveEnabled === GROUP_SWITCH_ENUM.OPEN} disabled={loading} />
      </Grid>
    </MenuItem>
  )
}
