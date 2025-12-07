import { useRequest } from "ahooks"
import React from "react"
import { useTranslation } from "react-i18next"

import { MenuItem, Switch } from "~/components"
import { Group } from "~/entities"
import { useFlashToast } from "~/hooks"
import { groups } from "~/services"
import { Grid } from "~/system"
import { isShowErrorMessage } from "~/utils/service"

type GroupTurnOffAudioAndVideoProps = {
  group: Group
}
export const GroupTurnOffAudioAndVideo: React.FC<GroupTurnOffAudioAndVideoProps> = ({ group }) => {
  const { t } = useTranslation()
  const flashToast = useFlashToast()

  // 群关闭音视频
  const { loading: groupTurnOffAudioAndVideoRunLoading, run: groupTurnOffAudioAndVideoRun } = useRequest(
    groups.toggleGroupTurnOffAudioAndVideo,
    {
      manual: true,
      onSuccess: () => {},
      onError: (error: any) => {
        if (isShowErrorMessage(error)) {
          flashToast(error.message)
        }
      },
    },
  )
  /* 群关闭音视频 */
  const onGroupTurnOffAudioAndVideoChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (!group) return

    groupTurnOffAudioAndVideoRun(group.id, event.target.checked)
  }

  if (group.currentUserRole === "MEMBER") return null

  return (
    <MenuItem>
      <Grid container justifyContent="space-between" alignItems="center">
        <Grid color="common.foreground" typography="common">
          <Grid color="common.foreground" typography="common">
            {t("群关闭音视频")}
          </Grid>
        </Grid>

        <Switch
          onChange={onGroupTurnOffAudioAndVideoChange}
          checked={group.isNetCall ?? false}
          disabled={groupTurnOffAudioAndVideoRunLoading}
        />
      </Grid>
    </MenuItem>
  )
}
