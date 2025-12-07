import { useTranslation } from "react-i18next"

import { IconButton } from "~/components"
import { DEFAULT_FRIEND_ID } from "~/constant"
import { User } from "~/entities"
import { useSendInvitation } from "~/hooks"
import { Grid } from "~/system"
import { isCurrentUser } from "~/utils/isCurrentUser"
import { useCurrentRoleConfigById } from "~/websocket/hooks/useCurrentUserRoleConfig"

import { ReactComponent as ProfileChatIcon } from "./assets/icon-profile-chat.svg"

type Props = {
  friendOrUser: User
}

export function AddFriendIconButton(props: Props) {
  const { friendOrUser } = props
  const sendInvitation = useSendInvitation()
  const { t } = useTranslation()

  const { roleConfig: allowAddFriend } = useCurrentRoleConfigById("allowAddFriend")

  if (!allowAddFriend?.configValue) return null

  if (isCurrentUser(friendOrUser.id)) return null

  if (friendOrUser.id === DEFAULT_FRIEND_ID.SYSTEM_ANOUNCEMENT) return null

  return (
    <Grid container gap={20} px={30} py={20} flexGrow={1} justifyContent="flex-end">
      <IconButton iconColor="PRIMARY" iconNode={<ProfileChatIcon />} onClick={() => sendInvitation(friendOrUser)}>
        {t("添加好友")}
      </IconButton>
    </Grid>
  )
}
