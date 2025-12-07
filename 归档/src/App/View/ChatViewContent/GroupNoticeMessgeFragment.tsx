import React from "react"
import { useTranslation } from "react-i18next"

import { Divider, IconButton } from "~/components"
import { EntityPopup, IGroup, GroupNotificationsType } from "~/entities"
import { useFlashToast, useGetGroupById, useGropAnnouncementContent } from "~/hooks"
import { getGroupNoticeOne } from "~/services/java/groups"
import { popupModule, setGroupNoticeDialog } from "~/StateManager"
import { openGroupAnnouncementListModal, openGroupNoticeDetailsModal } from "~/StateManager/Popup/processor"
import { Grid } from "~/system"

import { ReactComponent as HornIcon } from "./assets/icon-horn.svg"
import { GroupNoticeText } from "./GroupNoticeText"

type GroupNoticeMessgeFragmentProps = {
  message: GroupNotificationsType
}
const gridProps = {
  maxWidth: "100%",
  width: 250,
  height: 140,
  bgcolor: "cardMessageFragment.bgcolor",
  borderRadius: 4,
  sx: { cursor: "text" },
  px: 10,
  py: 10,
  gap: 10,
}
/**
 * 群公告消息最小单元
 * @constructor
 */

export const GroupNoticeMessgeFragment: React.FC<GroupNoticeMessgeFragmentProps> = ({ message }) => {
  const { t } = useTranslation()
  const {
    event: {
      event: { announcement, announcementTranslate, noticeId },
    },
  } = message.body
  const flashToast = useFlashToast()

  // 群公告内容
  const announcementContent = useGropAnnouncementContent(announcement, announcementTranslate)
  const group = useGetGroupById(message.targetId)

  async function openGroupAnnouncementList() {
    if (!group) {
      return
    }

    const result = await getGroupNoticeOne({ groupId: group.id, noticeId: Number(noticeId) })

    if (result) {
      openGroupNoticeDetailsModal(result.noticeId)
    } else {
      flashToast(t("群公告已被删除"))
    }
  }

  return (
    <Grid {...gridProps}>
      <>
        <Grid
          flex={1}
          container
          alignItems="center"
          gap={10}
          color="systemNotificationDateilModal.subtitleColor"
          typography="favorites"
          sx={{ cursor: "pointer" }}
          onClick={openGroupAnnouncementList}
        >
          <IconButton iconNode={<HornIcon />} />
          {t("群公告")}
        </Grid>
        <Divider my={10} />
        <GroupNoticeText message={announcementContent} />
      </>
    </Grid>
  )
}
