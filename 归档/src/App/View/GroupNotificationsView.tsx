import { useEffect } from "react"
import { useTranslation } from "react-i18next"
import { Virtuoso } from "react-virtuoso"

import { MobileActionTitle } from "~/components/MobileActionTitle"
import { useGroupNotifications, useGroupNotificationsUnRead } from "~/hooks"
import { groupNotifications as groupNotificationsFn, messages } from "~/services"
import { session } from "~/session"
import { groupModule, setGroupNotificationsUnReadCount } from "~/StateManager"
import { Box, Grid } from "~/system"

import emptyFriendsImageDark from "./assets/image-empty-friend-requests-dark.svg?url"
import emptyFriendsImageLight from "./assets/image-empty-friend-requests-light.svg?url"
import { EmptyImage } from "./EmptyImage"
import { MemoedGroupNotificationsViewCard } from "./GroupNotificationsViewCard"

/**
 * 群通知管理视图
 *
 * @returns 群通知管理视图节点
 */
export const GroupNotificationsView: React.FC = () => {
  const { t } = useTranslation()

  const groupNotifications = useGroupNotifications()
  const { unReadCount, messageId } = useGroupNotificationsUnRead()

  // 加载群通知列表
  useEffect(() => {
    if (session.userId) {
      void groupNotificationsFn.fetchGroupNotifications()
    }
  }, [])

  useEffect(() => {
    if (unReadCount && messageId) {
      readGroupNotifications()
    }
  }, [unReadCount, messageId])

  async function readGroupNotifications() {
    try {
      await messages.groupNotificationsReadMessage(messageId)
      groupModule.dispatch(setGroupNotificationsUnReadCount({ unReadCount: 0, messageId: "" }))
    } catch (e) {
      console.log(e)
    }
  }

  return (
    <>
      <MobileActionTitle title={t("群通知管理视图")} backTo={"/contactBook"} />
      <Grid container={true} flexDirection="column" pl={20} gap={20} flexGrow={1} flexWrap={"nowrap"}>
        {groupNotifications.length === 0 ? (
          <EmptyImage
            lightSrc={emptyFriendsImageLight}
            darkSrc={emptyFriendsImageDark}
            translationKey="群通知列表为空提示语句"
          />
        ) : (
          <Virtuoso
            totalCount={groupNotifications.length}
            data={groupNotifications}
            itemContent={(index, item) => (
              <Box mt={16} key={item.memreqUuid} sx={{ minHeight: 20 }}>
                <MemoedGroupNotificationsViewCard groupNotifications={item} />
              </Box>
            )}
          />
        )}
      </Grid>
    </>
  )
}
