import { t } from "i18next"

import { IconButton } from "~/components"
import { User } from "~/entities"
import { useFlashToast } from "~/hooks"
import { users } from "~/services"
import { popupModule, setBlackFriendModal, updateBlockedUser, userModule } from "~/StateManager"
import { isShowErrorMessage } from "~/utils/service"

import { ReactComponent as ProfileBlockFriendIcon } from "./assets/icon-profile-block-friend.svg"
import { ReactComponent as ProfileMoveOutBlackListIcon } from "./assets/icon-profile-move-out-blacklist.svg"

type Props = { friendOrUser: User }

export function FriendBlacklist(props: Props) {
  const { friendOrUser: user } = props
  const flashToast = useFlashToast()

  const openBlockFriendConfirmationModal = () => {
    popupModule.dispatch(setBlackFriendModal({ ...user }))
  }

  async function onRemoveFromBlockListClick() {
    try {
      await users.addOrRemoveFromBlockList(user.id, false)
      userModule.dispatch(updateBlockedUser({ id: user.id, user, blocked: false }))
    } catch (error: any) {
      if (isShowErrorMessage(error)) {
        flashToast(error.message)
      }
    }
  }

  if (user.blocked) {
    return (
      <IconButton
        title={t("移除黑名单")}
        iconColor="PRIMARY"
        iconNode={<ProfileMoveOutBlackListIcon style={{ width: 30, height: 30 }} />}
        onClick={onRemoveFromBlockListClick}
      />
    )
  }

  return (
    <IconButton
      sx={{ pr: 0, pt: 6 }}
      title={t("黑名单")}
      iconColor="SECONDARY"
      iconNode={<ProfileBlockFriendIcon style={{ width: 30, height: 30 }} />}
      onClick={openBlockFriendConfirmationModal}
    />
  )
}
