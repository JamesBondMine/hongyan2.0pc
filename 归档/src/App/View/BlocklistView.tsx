import { useCallback, useMemo } from "react"
import { useTranslation } from "react-i18next"
import { useNavigate } from "react-router"

import { Divider, IconButton } from "~/components"
import { MobileActionTitle } from "~/components/MobileActionTitle"
import type { User } from "~/entities"
import { useGetUser, useSetSetting, useBlockListFriend } from "~/hooks"
import { getUserById } from "~/StateManager"
import { Grid } from "~/system"
import { generateSortedPinyinMap } from "~/utils/generateSortedPinyinMap"

import { ReactComponent as BackIcon } from "./assets/icon-back.svg"
// import emptyChatImageDark from "./assets/image-empty-chat-dark.svg?url"
// import emptyChatImageLight from "./assets/image-empty-chat-light.svg?url"
import emptyFriendsImageDark from "./assets/image-empty-friend-requests-dark.svg?url"
import emptyFriendsImageLight from "./assets/image-empty-friend-requests-light.svg?url"
import { BlockListViewCard } from "./BlocklistViewCard"
import { EmptyImage } from "./EmptyImage"

/**
 * 黑名单管理视图
 *
 * @returns 黑名单管理视图节点
 */
export const BlockListView: React.FC = () => {
  const { t } = useTranslation()
  const navigate = useNavigate()

  const setViewKey = useSetSetting("viewKey")
  const onBackClick = useCallback(() => {
    setViewKey("FRIENDS")
    // navigate(-1)
    navigate("/contactBook/friends")
  }, [setViewKey])

  // const getUser = useGetUser()
  const blockListFriend = useBlockListFriend()
  const groupedUsers = useMemo(() => {
    // const blocklistUsers = blockListFriend.map((id) => getUserById(id)).filter((user) => user !== undefined) as User[]

    return generateSortedPinyinMap(blockListFriend)
  }, [blockListFriend])

  return (
    <>
      <MobileActionTitle title={t("黑名单")} onBack={onBackClick} isShowBack={true}>
        {/* <IconButton iconNode={<BackIcon />} onClick={onBackClick}>
          <Grid color="primary.main">{t("返回")}</Grid>
        </IconButton> */}
      </MobileActionTitle>

      <Grid container flexDirection="column" p={20} gap={20} flexGrow={1}>
        {Array.from(groupedUsers).map(([initial, usersForInitial]) => (
          <Grid key={initial} container flexDirection="column">
            <Grid color="#999999" typography="common">
              {initial}
            </Grid>
            <Divider mt={6} mb={10} borderBottom={1} borderColor="friendsListDivider.border" />
            <Grid container flexDirection="column" gap={12}>
              {usersForInitial.map((user) => (
                <BlockListViewCard key={user.id} user={user} />
              ))}
            </Grid>
          </Grid>
        ))}
        {blockListFriend.length === 0 && (
          <EmptyImage
            lightSrc={emptyFriendsImageLight}
            darkSrc={emptyFriendsImageDark}
            translationKey="黑名单为空提示语句"
          />
        )}
      </Grid>
    </>
  )
}
