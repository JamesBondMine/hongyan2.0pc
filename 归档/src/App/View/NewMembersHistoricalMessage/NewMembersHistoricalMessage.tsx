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

export const NewMembersHistoricalMessage: React.FC<GroupIsShowHistoryProps> = ({ group }) => {
  const { t } = useTranslation()
  const flashToast = useFlashToast()

  // 确认1
  const { loading: groupIsShowHistoryRunLoading, run: groupIsShowHistoryRun } = useRequest(
    groups.toggleGroupIsShowHistory,
    {
      manual: true,
      onSuccess: (data, params) => {
        group && groupModule.dispatch(updateGroup(group.id, { isShowHistory: params[1] ? 1 : 0 }))
      },
      onError: (error: any) => {
        if (isShowErrorMessage(error)) {
          flashToast(error.message)
        }
      },
    },
  )
  /* 确认 */
  const onGroupIsShowHistoryChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (!group) return

    groupIsShowHistoryRun(group.id, event.target.checked)
  }

  if (group.currentUserRole === "MEMBER") return null

  return (
    <MenuItem>
      <Grid container justifyContent="space-between" alignItems="center">
        <Grid color="common.foreground" typography="common">
          <Grid color="common.foreground" typography="common">
            {t("新成员历史消息查看")}
          </Grid>
        </Grid>
        <Switch
          onChange={onGroupIsShowHistoryChange}
          checked={group.isShowHistory === 1}
          disabled={groupIsShowHistoryRunLoading}
        />
      </Grid>
    </MenuItem>
  )
}
