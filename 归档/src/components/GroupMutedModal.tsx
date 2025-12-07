import { useTranslation } from "react-i18next"

import { Button } from "~/components/Button"
import { Modal } from "~/components/Modal"
import { useGeometry, useMuteGroupMember } from "~/hooks"
import { Grid } from "~/system"
import { EntityId } from "~/utils"

interface GroupMutedModalProps {
  fromUserId: EntityId
  groupId: EntityId
  // 点击取消回调
  onCancel(): void
}
function GroupMutedModal(props: GroupMutedModalProps) {
  const { onCancel, groupId, fromUserId } = props

  const geometry = useGeometry(document.querySelector("body"))
  const { t } = useTranslation()
  const muteGroupMember = useMuteGroupMember(groupId, fromUserId)

  function onOK() {
    muteGroupMember(true, -1)
    onCancel()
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
        {t("永久禁言提示")}
      </Grid>

      <Grid color="confirmationModal.foregroundContent" container gap={8} justifyContent="center">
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

export default GroupMutedModal
