import { useToggle } from "ahooks"
import { useTranslation } from "react-i18next"

import { Checkbox, Modal } from "~/components"
import { Conversation, Group, User } from "~/entities"
import { useCurrentConversation, useFlashToast, useGeometry, useGetGroupById } from "~/hooks"
import { groups } from "~/services"
import { deleteMember, groupDeleteFromUsersMessage, groupModule } from "~/StateManager"
import { Grid } from "~/system"
import { EntityId } from "~/utils"
import { isShowErrorMessage } from "~/utils/service"

import { Button } from "./Button"

export type GroupMemberClearModalProps = {
  // 点击确定回调
  users: User[]
  onConfirm?(): void
  // 点击取消回调
  onCancel?(): void
}

export const GroupMemberClearModal: React.FC<GroupMemberClearModalProps> = (props: GroupMemberClearModalProps) => {
  const { onCancel, onConfirm, users } = props
  const { t } = useTranslation()
  const geometry = useGeometry(document.querySelector("body"))
  const currentConversation = useCurrentConversation()
  const group = useGetGroupById(currentConversation?.targetId) as Group
  const [checked, { toggle: toggleChecked }] = useToggle(false)
  const flashToast = useFlashToast()
  const onClose = () => {
    onCancel && onCancel()
  }

  const onDeleteConfirm = async () => {
    const removeMemberIds = users.map(({ id }: { id: EntityId }) => id)
    const conversationId = (currentConversation as Conversation).id

    if (checked) {
      groupDeleteFromUsersMessage(removeMemberIds, conversationId)
    }

    try {
      const { clientTime } = await groups.removeGroupMembers(group.id, removeMemberIds, checked)
      // 删除群成员后手动更新群人数
      // groupModule.dispatch(
      //   updateGroup(group.id, {
      //     memberCount: group.memberCount - removeMemberIds.length,
      //   }),
      // )
      groupModule.dispatch(deleteMember(group.id, removeMemberIds, clientTime))
      // groupModule.dispatch(updateGroupListUpdateTime(Date.now()))
      onConfirm && onConfirm()
    } catch (error: any) {
      if (isShowErrorMessage(error)) {
        flashToast(error.message)
      }
    }
  }

  if (!geometry) {
    return null
  }

  return (
    <Modal
      className="zero-confirmation-modal"
      anchorX={geometry.center}
      anchorY={geometry.middle}
      placementX="CENTER"
      placementY="MIDDLE"
      zIndex={300}
      width={320}
      p={30}
      pb={20}
      boxSizing="border-box"
      style={{ transform: "translateX(-50%) translateY(-50%) translateY(-10vh)", zIndex: 300 }}
    >
      <Grid
        container
        justifyContent="left"
        mb={18}
        sx={{
          color: "#333",
          fontSize: "16px",
          fontWeight: 500,
        }}
      >
        {t("移除群成员")}
      </Grid>
      <Grid
        container
        justifyContent="left"
        mb={8}
        sx={{
          color: "#666",
          fontSize: "14px",
          fontWeight: 400,
        }}
      >
        {t("将所选成员移除群聊")}
      </Grid>
      <Grid
        container
        color="entityCard.foregroundContent"
        justifyContent="left"
        mb={40}
        gap={8}
        sx={{
          color: "#999",
          fontSize: "14px",
          fontWeight: 400,
        }}
        onClick={toggleChecked}
      >
        <Checkbox flexShrink={0} width={18} height={18} checked={checked} />
        {t("删除所选成员全部已发消息")}
      </Grid>
      <Grid color="confirmationModal.foregroundContent" container gap={8} justifyContent="right">
        <Button
          onClick={onClose}
          sx={{
            color: "groupAnnouncementDetailsModal.cancelButtonForeground",
            bgcolor: "groupAnnouncementDetailsModal.cancelButtonBackground",
          }}
        >
          {t("取消")}
        </Button>
        <Button onClick={onDeleteConfirm} color="PRIMARY">
          {t("确定")}
        </Button>
      </Grid>
    </Modal>
  )
}
