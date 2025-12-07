import { useTranslation } from "react-i18next"

import { ConfirmationModal } from "~/components"
import { User } from "~/entities"
import { useBlockFriend } from "~/hooks"
import { popupModule, setBlackFriendModal } from "~/StateManager"

/**
 * 删除模态确认对话框
 *
 * @returns 删除模态确认对话框节点
 */

export const BlockFriendConfirmationModal = ({ data }: { data: User }) => {
  const { t } = useTranslation()
  const blockFriend = useBlockFriend(data)

  async function onConfirmBlock() {
    const blocked = await blockFriend()
    blocked && closeBlockFriendConfirmationModal()
  }
  const closeBlockFriendConfirmationModal = () => {
    popupModule.dispatch(setBlackFriendModal(undefined))
  }

  if (!data) {
    return null
  }

  return (
    <ConfirmationModal title={t("黑名单")} onConfirm={onConfirmBlock} onCancel={closeBlockFriendConfirmationModal}>
      {t("添加联系人至黑名单确认对话框标题")}
    </ConfirmationModal>
  )
}
