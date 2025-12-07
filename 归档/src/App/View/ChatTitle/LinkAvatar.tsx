import React from "react"

import { ReactComponent as GroupIcon } from "~/App/View/ChatTitle/assets/groupIcon.svg"
import { ReactComponent as MessageIcon } from "~/App/View/ChatTitle/assets/message.svg"
import { Avatar } from "~/components"
import { GROUP_NOTICE_MESSAGE_ID, MESSAGE_TAB_ID } from "~/constant"
import { Link } from "~/Provider/CustomLinkProvider"
import { Grid } from "~/system"
import { makeFileUrl } from "~/utils"

type LinkAvatarProps = {
  link: Link
}
export const LinkAvatar: React.FC<LinkAvatarProps> = ({ link }) => {
  switch (link.tagId) {
    case MESSAGE_TAB_ID:
      return (
        <Grid container alignItems={"center"}>
          <MessageIcon width={20} height={19} />
        </Grid>
      )
    case GROUP_NOTICE_MESSAGE_ID:
      return (
        <Grid container alignItems={"center"}>
          <GroupIcon width={20} height={19} />
        </Grid>
      )
    default:
      return <Avatar src={makeFileUrl(link.tagIcon)} size={15} />
  }
}
