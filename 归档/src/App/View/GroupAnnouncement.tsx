import { useCallback } from "react"
import { useTranslation } from "react-i18next"

import { IconButton } from "~/components"
import type { User, IGroup } from "~/entities"
import { useGropAnnouncementContent } from "~/hooks"
import { groupModule, updateGroup } from "~/StateManager"
import { openGroupAnnouncementListModal } from "~/StateManager/Popup/processor"
import { Box, Grid } from "~/system"

import { ReactComponent as CloseIcon } from "./assets/icon-close.svg"
import { ReactComponent as StickyIcon } from "./assets/icon-sticky.svg"

export type TGroupAnnouncement = {
  // 发布公告的用户信息
  announcementPublisherInfo: User
  // 群组信息
  group: IGroup
  // 用于关闭公告的回调函数
  closeGroupAnnouncement(): void
}

// TODO: 群公告现在还没有删除逻辑,暗黑模式的颜色设计图没给

/**
 * 群组群公告
 *
 * @param props 群组群公告属性
 * @returns 群组群公告节点
 */
export const GroupAnnouncement: React.FC<TGroupAnnouncement> = ({
  announcementPublisherInfo,
  group,
  closeGroupAnnouncement,
}) => {
  const { t } = useTranslation()
  const announcementTitle = `${announcementPublisherInfo.nickname}：[${t("群公告")}]`

  // 关闭群公告
  const onCloseClick = useCallback(() => {
    if (group.announcement) {
      const { publisherUserId, content, translateContent, isShow, id } = group.announcement
      const newAnnouncement = { id, isShow, isRead: true, publisherUserId, content, translateContent }

      closeGroupAnnouncement()
      groupModule.dispatch(updateGroup(group?.id, { announcement: newAnnouncement }))
    }
  }, [group, closeGroupAnnouncement])

  // 点击群公告
  const onGroupAnnouncementClick = useCallback(
    (group: IGroup | undefined) => () => {
      if (group === undefined) {
        return
      }

      openGroupAnnouncementListModal(group.id)
    },
    [group],
  )

  // 群公告内容
  const announcementContent = useGropAnnouncementContent(
    group.announcement?.content || "",
    group.announcement?.translateContent || "",
  )

  if (!group.announcement) {
    return null
  }

  return (
    <>
      <Grid px={20}>
        <Grid
          container
          p={8}
          mt={10}
          border={1}
          borderRadius={6}
          borderColor="groupAnnouncement.border"
          bgcolor="groupAnnouncement.background"
          typography="groupAnnouncementContent"
          flexWrap="nowrap"
          top={0}
          left={20}
          right={20}
          zIndex={1}
        >
          <Grid
            container
            flexGrow={1}
            flexWrap="nowrap"
            mr={20}
            sx={{ cursor: "pointer" }}
            onClick={onGroupAnnouncementClick(group)}
          >
            <Grid flexShrink={0} sx={{ width: 16, aspectRatio: "1" }}>
              <StickyIcon />
            </Grid>

            <Grid container ml={8}>
              <Grid color="groupAnnouncement.foregroundTitle">{announcementTitle}</Grid>
              <Box
                color="groupAnnouncement.foregroundContent"
                width="100%"
                overflow="hidden"
                whiteSpace="nowrap"
                textOverflow="ellipsis"
              >
                {/* {group.announcement.content} */}
                {announcementContent}
              </Box>
            </Grid>
          </Grid>
          <IconButton iconNode={<CloseIcon />} sx={{ mr: 13 }} onClick={onCloseClick} />
        </Grid>
      </Grid>
    </>
  )
}
