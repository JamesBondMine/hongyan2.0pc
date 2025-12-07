import React from "react"
import { useTranslation } from "react-i18next"
import Storage from "store"

import { MenuItem, Switch } from "~/components"
import { OssStorage } from "~/constant"
import { Group } from "~/entities"
import { useStopPropagation } from "~/hooks"
import { Grid } from "~/system"

import { CloseGroupCode } from "../closeGroupCode"
import { CloseGroupPrompt } from "../CloseGroupPrompt"
import { GroupInvitationConfirmation } from "../GroupInvitationConfirmation/GroupInvitationConfirmation"
import { GroupPrivate } from "../GroupPrivate/GroupPrivate"
import { GroupTurnOffAudioAndVideo } from "../GroupTurnOffAudioAndVideo/GroupTurnOffAudioAndVideo"
import { NewMembersHistoricalMessage } from "../NewMembersHistoricalMessage/NewMembersHistoricalMessage"

import { GroupActivityLevel } from "./components/groupActivityLevel"
import GroupRobotIconButton from "./GroupRootMembersIconButton"

interface GroupManageProps {
  onBackClick: () => void
  onGroupMuteChange: (event: React.ChangeEvent<HTMLInputElement>) => void
  muteGroupRunLoading: boolean
  group: Group
  onGroupRobotMemberListClick: () => void
}

const GroupManage: React.FC<GroupManageProps> = ({
  onBackClick,
  onGroupMuteChange,
  muteGroupRunLoading,
  group,
  onGroupRobotMemberListClick,
}) => {
  const { t } = useTranslation()
  const handleGroupManageClick = useStopPropagation(onBackClick)
  const initAppData = Storage.get(OssStorage.HTTP_NETWORK) ? Storage.get(OssStorage.HTTP_NETWORK).data : {}

  return (
    <>
      {/* 群机器人 */}
      <MenuItem
        style={{ paddingTop: "16px" }}
        captionNode={t("群机器人")}
        captionAddonNode={
          <GroupRobotIconButton onGroupRobotMemberListClick={onGroupRobotMemberListClick} groupId={group.id} />
        }
        gap={12}
      />
      {/* 全员禁言 */}
      <MenuItem>
        <Grid container justifyContent="space-between" alignItems="center">
          <Grid fontSize={14} color="common.foreground">
            {t("全员禁言")}
          </Grid>
          <Switch onChange={onGroupMuteChange} checked={group.groupMuted ?? false} disabled={muteGroupRunLoading} />
        </Grid>
      </MenuItem>
      {/* 群私密 */}
      <GroupPrivate group={group} />
      {/* 群邀请确认*/}
      <GroupInvitationConfirmation group={group} />
      {/* 新成员历史消息查看*/}
      <NewMembersHistoricalMessage group={group} />
      {/* 关闭群提示 */}
      <CloseGroupPrompt group={group} />
      {/*后台管理-是否开启音视频通话，关闭时，不显示*/}
      {/* 群关闭音视频*/}
      {initAppData.enableAudioAndVideoCalls === "1" && <GroupTurnOffAudioAndVideo group={group} />}
      {/* 关闭群二维码 */}
      <CloseGroupCode group={group} />
      {/* 群活跃等级 */}
      <GroupActivityLevel group={group} />
    </>
  )
}

export default GroupManage
