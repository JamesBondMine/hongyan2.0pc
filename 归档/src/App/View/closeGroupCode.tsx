// 关闭群二维码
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

type GroupIsShowHistoryProps = {
  group: Group
}

export const CloseGroupCode: React.FC<GroupIsShowHistoryProps> = ({ group }) => {
  const { t } = useTranslation()
  const flashToast = useFlashToast()

  // 确认1
  const { loading, run } = useRequest(groups.toggleGroupCode, {
    manual: true,
    onSuccess: (data, params) => {
      group && groupModule.dispatch(updateGroup(group.id, { isShowQrCode: params[1] ? 0 : 1 }))
    },
    onError: (error: any) => {
      if (isShowErrorMessage(error)) {
        flashToast(error.message)
      }
    },
  })
  /* 确认 */
  const onChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (!group) return

    run(group.id, event.target.checked)
  }

  if (group.currentUserRole === "MEMBER") return null

  return (
    <MenuItem>
      <Grid container justifyContent="space-between" alignItems="center">
        <Grid color="common.foreground" typography="common">
          <Grid color="common.foreground" typography="common">
            {t("关闭群二维码")}
          </Grid>
        </Grid>
        <Switch onChange={onChange} checked={group.isShowQrCode === 0} disabled={loading} />
      </Grid>
    </MenuItem>
  )
}
