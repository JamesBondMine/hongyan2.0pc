import { ReactPortal, useMemo, useState } from "react"
import { createPortal } from "react-dom"
import { useTranslation } from "react-i18next"

import { ConfirmationModal, GroupManagementOperationButton, Tooltip } from "~/components"
import { ReactComponent as IconTransferGroupOwner } from "~/components/assets/icon-transfer-group-owner.svg"
import { GroupMember } from "~/entities"
import { useFlashToast } from "~/hooks"
import { groups } from "~/services"
import { Entity, EntityId } from "~/utils"
import { isShowErrorMessage } from "~/utils/service"

interface TransferGroupLeaderLayerProps {
  index?: number
  groupId: EntityId
  groupMember: Entity<GroupMember>
}

export const TransferGroupLeaderLayer = (props: TransferGroupLeaderLayerProps) => {
  const { groupId, groupMember, index } = props
  const { t } = useTranslation()
  const flashToast = useFlashToast()
  const [transferLeaderNode, setTransferLeaderNode] = useState<ReactPortal>()

  const closeLayer = () => setTransferLeaderNode(undefined)

  const transferGroupLeader = async () => {
    try {
      const { id: userId } = groupMember

      if (!groupId || !userId) return

      await groups.transferGroupOwner(groupId, userId)

      closeLayer()
    } catch (error: any) {
      if (isShowErrorMessage(error)) {
        flashToast(error.message)
      }
    }
  }

  const confirmDialog = useMemo(
    () => (
      <ConfirmationModal
        title={t("移交群主")}
        confirmText={t("确定")}
        onCancel={closeLayer}
        onConfirm={transferGroupLeader}
      >
        {t("移交群主弹窗提示", {
          userName: groupMember?.nickname || groupMember?.title,
          defaultValue: "",
        })}
      </ConfirmationModal>
    ),
    [groupMember],
  )

  const openLayer = () => {
    setTransferLeaderNode(createPortal(confirmDialog, document.body))
  }

  return (
    <Tooltip title={t("移交群主")} placement={"LEFT"} isPlacementBottom={index === 0}>
      {transferLeaderNode}
      <GroupManagementOperationButton iconNode={<IconTransferGroupOwner />} onClick={openLayer} />
    </Tooltip>
  )
}
