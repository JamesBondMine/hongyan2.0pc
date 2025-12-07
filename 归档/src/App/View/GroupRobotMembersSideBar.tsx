import { EntityId } from "@reduxjs/toolkit"
import React, { useEffect, useState } from "react"
import { useTranslation } from "react-i18next"
import { Virtuoso } from "react-virtuoso"

import { SideBarProps } from "~/components"
import { MobileActionTitle } from "~/components/MobileActionTitle"
import { useStopPropagation, useUnsetFriendProfileDialog } from "~/hooks"
import { RobotList } from "~/services/java/biz-sdk/SystemService"
import { bizClient } from "~/services/java/clients"
import { Grid, Box } from "~/system"

import { EntityAvatar } from "../../components/EntityAvatar"
/**
 * 群聊成员侧边栏属性，可传入除 children 外侧边栏的属性
 */
export type GroupRobotMembersSideBarProps = {
  // 群聊成员
  // 点击返回回调
  onBackClick(): void
  groupId: EntityId
} & Omit<SideBarProps, "children">

/**
 * 群聊成员侧边栏
 *
 * @param props 群聊成员侧边栏属性
 * @returns 群聊成员侧边栏节点
 */

export const GroupRobotMembersSideBar: React.FC<GroupRobotMembersSideBarProps> = ({ groupId, onBackClick }) => {
  const { t } = useTranslation()
  /**
   * 返回时添加stopPropagation,防止关闭下层
   */
  const unsetFriendProfileDialog = useUnsetFriendProfileDialog()
  const onBackClickWithStopPropagation = useStopPropagation(() => {
    onBackClick()
    unsetFriendProfileDialog()
  })
  const [groupRobotList, setGroupRobotList] = useState<RobotList[]>([])
  const getRobotList = async () => {
    if (!groupId) return

    const res = await bizClient.system.getRobotList(groupId)
    setGroupRobotList(res)
  }
  useEffect(() => {
    getRobotList()
  }, [])

  return (
    <Box id="group-members-list" height="100%" sx={{ display: "flex", flexDirection: "column", overflowY: "auto" }}>
      <Virtuoso
        data={groupRobotList}
        itemContent={(_index, member) => (
          <Grid
            container
            alignItems="center"
            gap={8}
            sx={{
              borderRadius: 8,
              ":hover": {
                bgcolor: "common.backgroundSelected",
              },
            }}
            display="flex"
            justifyContent="space-around"
            height="60px"
          >
            <Grid>
              <EntityAvatar entity={member} size={36} whetherDisplayOnlineStatus={false} />
            </Grid>
            <Grid flex={1} width={0}>
              <Grid overflow="hidden" whiteSpace="nowrap" textOverflow="ellipsis">
                {member.robotName}
              </Grid>
              <Grid overflow="hidden" whiteSpace="nowrap" textOverflow="ellipsis">
                {member.robotDesc}
              </Grid>
            </Grid>
          </Grid>
        )}
      />
    </Box>
  )
}
