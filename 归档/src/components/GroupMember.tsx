import { EntityId } from "@reduxjs/toolkit"
import { debounce } from "lodash"
import React, { useCallback, useMemo } from "react"
import { useTranslation } from "react-i18next"

import { TransferGroupLeaderLayer } from "~/App/Popup/TransferGroupLeaderDialog"
import { ReactComponent as IconRemoveGroupAdmin } from "~/components/assets/icon-remove-group-admin.svg"
import { ReactComponent as IconSetGroupAdmin } from "~/components/assets/icon-set-group-admin.svg"
import type { GroupMember, GroupRole, User } from "~/entities"
import {
  DetailedGroupMember,
  useFlashToast,
  useGetGroupById,
  useGetUserDisplayName,
  useStopPropagation,
  useUnsetAllDialogs,
  useUnsetFriendProfileDialog,
} from "~/hooks"
import { useInvokeFriendProfileDialog } from "~/hooks/useInvokeFriendProfileDialog"
import { groups } from "~/services"
import { groupModule, updateMembers } from "~/StateManager"
import { Box, Grid } from "~/system"
import { getMemberLevelByScore } from "~/utils"
import { isShowErrorMessage } from "~/utils/service"

import { EntityAvatar } from "./EntityAvatar"
import { GroupManagementOperationButton } from "./GroupManagementOperationButton"
import { GroupMemberMuteButton } from "./GroupMemberMuteButton"
import { Tag, TagColor } from "./Tag"
import { Tooltip } from "./Tooltip"

/**
 * 群组成员属性
 */
export type GroupMemberProps = {
  index?: number
  // 群组成员实体
  entity: DetailedGroupMember
  // 群组ID
  groupId: EntityId
  isGroupOwner: boolean
  currentUserMember?: GroupMember
}

/**
 * 群组成员
 *
 * @param props 群组成员属性
 * @returns 群组成员节点
 */
export const GroupMemberElement: React.FC<GroupMemberProps> = ({
  index,
  groupId,
  entity,
  isGroupOwner,
  currentUserMember,
}) => {
  const { t } = useTranslation()
  const flashToast = useFlashToast()
  const unsetFriendProfileDialog = useUnsetFriendProfileDialog()
  const unsetAllDialogs = useUnsetAllDialogs()
  // const isFriend = useIsFriend()
  const { cardRef, onClick: onDialogClick } = useInvokeFriendProfileDialog(entity?.id)
  const getUserDisplayName = useGetUserDisplayName()
  const group = useGetGroupById(groupId)

  // 群成员角色 活跃度等级展示
  const groupMemberRole = useMemo(() => {
    if (!entity) return null

    const showLevelName = getMemberLevelByScore({
      score: entity.activityScore,
      isShowActivityLevel: group?.isActiveEnabled,
    })
    let showColor: TagColor = "NORMAL"
    let showRoleName = ""

    if (entity.role === "OWNER") {
      showColor = "PRIMARY"
      showRoleName = t("群主")
    } else if (entity.role === "ADMIN") {
      showColor = "SECONDARY"
      showRoleName = t("管理员")
    }

    if (!showRoleName && !showLevelName) return null

    return (
      <Tag color={showColor}>
        <Grid container gap={8}>
          {showLevelName && <Box>{showLevelName}</Box>}
          {showRoleName && <Box>{showRoleName}</Box>}
        </Grid>
      </Tag>
    )
  }, [entity, group?.isActiveEnabled])

  const onToggleAdminClick = debounce(async () => {
    unsetFriendProfileDialog()
    try {
      await groups.groupAdminMember(groupId, [entity.id], entity.role !== "ADMIN")
      groupModule.dispatch(
        updateMembers(groupId, {
          memberIds: [entity.id],
          properties: { role: entity.role !== "ADMIN" ? "ADMIN" : "MEMBER" },
        }),
      )
    } catch (error: any) {
      if (isShowErrorMessage(error)) {
        flashToast(error.message)
      }
    }
  }, 500)

  // TODO useGeometry 获取不到正确定位,暂时用clientX,clientY代替
  // const setFriendProfileDialog = useSetFriendProfileDialog()
  /**
   * 展示个人信息弹窗
   */
  const onClick = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      unsetAllDialogs()

      // if (entity.id === currentUser.id) {
      //   return
      // }

      // const { clientX: anchorX, clientY: anchorY } = e
      // const dialog: EntityPopup<User> = { entity, anchorX, anchorY, placementX: "LEFT" }

      // if (isFriend(entity.id)) {
      // setFriendProfileDialog({ ...dialog, hideBlock: true })
      // } else {
      // setSendInvitationDialog(dialog)
      // }
    },
    [entity.id, unsetAllDialogs],
  )
  const onClickWithoutPropagation = useStopPropagation(onClick)
  const onToggleAdminClickWithStopPropagation = useStopPropagation(onToggleAdminClick)

  const title = getUserDisplayName(entity as User)

  // const groupsMap = useGroupModel("groups")
  const canMute = useCallback(
    (targetUserRole: GroupRole) => {
      // const group = groupsMap[groupId]

      // if (!group || !group.members) return false

      // const currentUser = group.members[session.userId]

      if (!currentUserMember || !currentUserMember.role) return false

      const roleOrder = { OWNER: 0, ADMIN: 1, MEMBER: 2 }
      const currentUserRole = roleOrder[currentUserMember.role]
      const targetRole = roleOrder[targetUserRole]

      // 根据角色级别进行比较
      return currentUserRole < targetRole
    },
    [groupId, currentUserMember],
  )

  return (
    <Grid
      container
      alignItems="center"
      gap={8}
      sx={{
        padding: 8,
        borderRadius: 8,
        ":hover": {
          bgcolor: "common.backgroundSelected",
        },
      }}
      onClick={onClickWithoutPropagation}
    >
      <Grid ref={cardRef} className="zero-card-avatar">
        <EntityAvatar size={32} entity={entity} ref={cardRef} onClick={onDialogClick} />
      </Grid>
      <Grid container flex={1} flexWrap="nowrap" gap={8} justifyContent={"space-between"}>
        <Grid
          fontSize={12}
          fontWeight={500}
          color="common.foreground"
          flex={1}
          maxWidth={120}
          title={title}
          textOverflow="ellipsis"
          whiteSpace="nowrap"
          overflow="hidden"
        >
          {title}
        </Grid>
        {groupMemberRole}
      </Grid>
      {isGroupOwner && entity?.role !== "OWNER" && (
        <Grid>
          <Tooltip
            title={entity?.role === "MEMBER" ? t("设置群管理") : t("取消群管理")}
            isPlacementBottom={index === 0}
          >
            <GroupManagementOperationButton
              iconNode={entity?.role === "MEMBER" ? <IconSetGroupAdmin /> : <IconRemoveGroupAdmin />}
              onClick={onToggleAdminClickWithStopPropagation}
            />
          </Tooltip>
        </Grid>
      )}
      {isGroupOwner && currentUserMember && currentUserMember.id !== entity.id && (
        <TransferGroupLeaderLayer groupMember={entity} groupId={groupId} index={index} />
      )}
      {canMute(entity?.role) && <GroupMemberMuteButton entity={entity} groupId={groupId} index={index} />}
    </Grid>
  )
}
