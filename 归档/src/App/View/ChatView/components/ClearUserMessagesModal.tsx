import { useTranslation } from "react-i18next"

import { Button } from "~/components/Button"
import { Modal } from "~/components/Modal"
import { Conversation } from "~/entities"
import { useCurrentConversation, useGeometry } from "~/hooks"
import { groups } from "~/services"
import { groupDeleteFromUsersMessage } from "~/StateManager"
import { Grid } from "~/system"
import { EntityId } from "~/utils"

interface ClearUserMessagesModalProps {
  fromUser: { targetId: string; name: string }
  groupId: EntityId
  // 点击取消回调
  onCancel(): void
}
function ClearUserMessagesModal(props: ClearUserMessagesModalProps) {
  const { onCancel, groupId, fromUser } = props

  const geometry = useGeometry(document.querySelector("body"))
  const { t } = useTranslation()
  const currentConversation = useCurrentConversation()

  async function onOK() {
    try {
      await groups.deleteGroupMemberMessages(String(groupId), [fromUser.targetId])
      const conversationId = (currentConversation as Conversation).id
      groupDeleteFromUsersMessage([fromUser.targetId], conversationId)
      onCancel()
    } catch (e) {
      console.log(e)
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
        mb={16}
        sx={{
          color: "#333",
          fontSize: "16px",
          fontWeight: 500,
        }}
      >
        {t("清空用户消息标题")}
      </Grid>

      <Grid
        container
        justifyContent="left"
        mb={24}
        sx={{
          color: "#666",
          fontSize: "14px",
          lineHeight: "20px",
        }}
      >
        {t("清空用户消息提示", { user: fromUser.name })}
      </Grid>

      <Grid color="confirmationModal.foregroundContent" container gap={8} justifyContent="right">
        <Button
          onClick={onCancel}
          sx={{
            color: "groupAnnouncementDetailsModal.cancelButtonForeground",
            bgcolor: "groupAnnouncementDetailsModal.cancelButtonBackground",
          }}
        >
          {t("取消")}
        </Button>
        <Button onClick={onOK} color="PRIMARY">
          {t("确定")}
        </Button>
      </Grid>
    </Modal>
  )
}

export default ClearUserMessagesModal
