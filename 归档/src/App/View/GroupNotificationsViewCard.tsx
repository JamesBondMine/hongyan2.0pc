/**
 * 导入React、useRef和useTranslation组件，以及其他所需的依赖。
 */
import React, { useRef } from "react"
import { useTranslation } from "react-i18next"

import { Button, GroupNotificationsEntityCard } from "~/components"
import type { GroupNotifications, IGroupChat, User } from "~/entities"
import { useAcceptGroupNotifications, useGetGroupById, useStopPropagation, useGetUserById } from "~/hooks"
import { TranslationKey } from "~/i18n"
import { fetchUser } from "~/StateManager"
import { Grid, PopupAnchor } from "~/system"

/**
 * 定义群通知状态的枚举类型。
 */
export enum GroupNotificationsStatus {
  // 已接受邀请
  ACCEPTED = "ACCEPTED",
  // 等待确认中（收到，未过期）
  PENDING = "PENDING",
  // 邀请已过期
  EXPIRED = "EXPIRED",
  // 拒绝
  REJECT = "REJECT",
  // 已发送邀请（发出，未过期）
  SENT = "SENT",
}

/**
 * 定义群通知状态映射，将状态映射到对应的翻译键。
 */
const groupNotificaStatusMap: Record<
  Exclude<GroupNotificationsStatus, GroupNotificationsStatus.PENDING | GroupNotificationsStatus.SENT>,
  TranslationKey
> = {
  [GroupNotificationsStatus.ACCEPTED]: "已添加",
  [GroupNotificationsStatus.EXPIRED]: "已过期",
  [GroupNotificationsStatus.REJECT]: "已拒绝",
}

/**
 * 定义群通知状态的映射，将数字状态映射到对应的群通知状态。
 *
 * 0：初始化 1：申请 2：通过 3：过期 4:已进群 5.拒绝
 */
const statusMapping: Record<number, GroupNotificationsStatus> = {
  2: GroupNotificationsStatus.ACCEPTED,
  4: GroupNotificationsStatus.ACCEPTED,
  3: GroupNotificationsStatus.EXPIRED,
  1: GroupNotificationsStatus.PENDING,
  5: GroupNotificationsStatus.REJECT,
}

/**
 * 根据接受状态获取群通知状态的详细信息。
 *
 * @param {number} acceptedStatus - 接受状态
 *
 * @returns {Object} 包含群通知状态的详细信息
 */
const getNotificationStatusDetails = (acceptedStatus: number) => {
  const groupNotificationStatus = statusMapping[acceptedStatus] || GroupNotificationsStatus.SENT

  const isPending = groupNotificationStatus === GroupNotificationsStatus.PENDING
  const knownStatus =
    groupNotificationStatus !== GroupNotificationsStatus.PENDING &&
    groupNotificationStatus !== GroupNotificationsStatus.SENT

  const statusLabel = knownStatus ? groupNotificaStatusMap[groupNotificationStatus] : undefined

  return { isPending, statusLabel }
}

/**
 * 定义群通知视图卡片属性。
 */
export type GroupNotificationsRequestsViewCardProps = {
  // 群通知 entity
  groupNotifications: GroupNotifications
  // 当Anchor变化时
  onAnchorChange?: (anchor?: PopupAnchor) => void
}

/**
 * 群通知视图卡片组件。
 *
 * @param {GroupNotificationsRequestsViewCardProps} props - 群通知视图卡片属性
 * @returns {React.FC} 群通知视图卡片节点
 */
export const GroupNotificationsViewCard: React.FC<GroupNotificationsRequestsViewCardProps> = ({
  groupNotifications,
}) => {
  const cardRef = useRef<HTMLDivElement>(null)

  const { t } = useTranslation()

  const {
    beInviteNickname,
    beInviteUserId,
    beStatus,
    beUserAvatarFileName,
    groupId,
    memreqUuid,
    userAvatarFileName,
    userNickName,
    userUid,
    roleId,
    beDesc,
  } = groupNotifications

  // 我邀请你进群
  // const peerUser = useGetUserById(peerUserId) // 我
  // const toUser = useGetUserById(toUserId) // 你
  const peerUser = {
    id: beInviteUserId,
    nickname: beInviteNickname,
    avatar: beUserAvatarFileName,
    roleId,
  } // 我
  const toUser = {
    id: userUid,
    nickname: userNickName,
    avatar: userAvatarFileName,
  } // 你
  const groupInformation = useGetGroupById(groupId) // 群信息

  // if (!peerUser || !toUser) {
  //   // dispatch(fetchUser({ id: peerUserId }))
  //   // dispatch(fetchUser({ id: toUserId }))
  //   fetchUser(peerUserId)
  //   fetchUser(toUserId)
  // }

  // 按钮触发
  const acceptInvitation = useAcceptGroupNotifications(groupId, memreqUuid)
  const acceptInvitationWithoutPropagation = useStopPropagation(acceptInvitation)

  if (!beInviteUserId || !userUid || !groupInformation || !beStatus) {
    return null
  }

  const { isPending, statusLabel } = getNotificationStatusDetails(beStatus)

  return (
    <>
      <GroupNotificationsEntityCard
        ref={cardRef}
        gap={12}
        mr={20}
        entity={peerUser as User}
        toEntity={toUser as User}
        groupInformation={groupInformation as IGroupChat}
        color="common.foreground"
        beDesc={beDesc}
        cardAddonNode={
          <>
            {isPending ? (
              <Grid style={{ marginLeft: "auto" }}>
                <Button
                  color="SECONDARY"
                  onClick={(event: React.MouseEvent<HTMLButtonElement>) => acceptInvitationWithoutPropagation(event, 2)}
                  style={{ marginRight: 20 }}
                >
                  {t("拒绝")}
                </Button>
                <Button
                  color="PRIMARY"
                  onClick={(event: React.MouseEvent<HTMLButtonElement>) => acceptInvitationWithoutPropagation(event, 1)}
                >
                  {t("同意")}
                </Button>
              </Grid>
            ) : (
              statusLabel && (
                <Grid
                  color="text.foreground"
                  sx={{ color: [2, 4].includes(beStatus) ? "#4791FF" : "" }}
                  width={72}
                  fontSize={14}
                  lineHeight="16px"
                  textAlign="center"
                  style={{ marginLeft: "auto" }}
                >
                  {statusLabel && t(statusLabel)}
                </Grid>
              )
            )}
          </>
        }
        titleNodeProps={{ fontWeight: 300, fontSize: 14 }}
        centerGridProps={{ justifyContent: "center" }}
      />
    </>
  )
}

export const MemoedGroupNotificationsViewCard = React.memo(GroupNotificationsViewCard)
