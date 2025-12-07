import React, { PropsWithChildren, useCallback, useMemo } from "react"
import { useTranslation } from "react-i18next"
import { useNavigate } from "react-router"
import { GroupedVirtuoso } from "react-virtuoso"

import { Divider, IconButton } from "~/components"
import { MobileActionTitle } from "~/components/MobileActionTitle"
import { useFriends, useSetSetting } from "~/hooks"
import { usePopupModel } from "~/StateManager"
import { Box, Grid } from "~/system"
import { generateOverflow } from "~/utils"
import { groupUsersFun } from "~/utils/generateSortedPinyinMap"

import { ReactComponent as BlockListIcon } from "./assets/icon-black-list.svg"
import emptyContactsImageDark from "./assets/image-empty-contacts-dark.svg?url"
import emptyContactsImageLight from "./assets/image-empty-contacts-light.svg?url"
import { EmptyImage } from "./EmptyImage"
import { FriendsViewCard, FriendsViewCardProps } from "./FriendsViewCard"

const MemoedGroupItem = React.memo((props: PropsWithChildren) => (
  <Box py={6} bgcolor="common.background">
    <Grid color="common.foreground" typography="common">
      {props.children}
    </Grid>
    <Divider mt={6} mb={0} borderBottom={1} borderColor="friendsListDivider.border" />
  </Box>
))

const MemoedFriendsViewCard = React.memo((props: FriendsViewCardProps) => (
  <Box py={8}>
    <FriendsViewCard {...props} />
  </Box>
))

/**
 * 好友管理视图
 *
 * @returns 好友管理视图节点
 */
export const FriendsView: React.FC = () => {
  // 初始化拉取后不再拉取数据
  // useLoadFriendsEffect()
  const { t } = useTranslation()
  // const [friends, setFriends] = useState<User[]>([])
  const friends = useFriends()
  // const users = useUserModel("users")
  const friendProfileDialog = usePopupModel("friendProfileDialog")
  // const groupedFriends = useMemo(() => generateSortedPinyinEntries(friends), [friends])
  const groupedFriends = useMemo(() => groupUsersFun(friends.filter((x) => x.id)), [friends])
  const setViewKey = useSetSetting("viewKey")
  const navigate = useNavigate()
  const onBlockListClick = useCallback(() => {
    setViewKey("BLOCKLIST")
    navigate("/contactBook/blockList")
  }, [setViewKey])

  const groupContentRenderer = useCallback(
    (index: number) => <MemoedGroupItem>{groupedFriends.groups[index]}</MemoedGroupItem>,
    [groupedFriends.groups],
  )

  const itemContentRenderer = useCallback(
    (index: number) => {
      return <MemoedFriendsViewCard key={groupedFriends.users[index].id} user={groupedFriends.users[index]} />
    },
    [groupedFriends.users],
  )

  return (
    <>
      <MobileActionTitle title={t("好友管理视图标题")} backTo={"/contactBook"}>
        <IconButton iconNode={<BlockListIcon />} onClick={onBlockListClick}>
          <Grid color="primary.main">{t("黑名单")}</Grid>
        </IconButton>
      </MobileActionTitle>
      <Grid container={true} flexDirection="column" px={20} pt={15} gap={20} flexGrow={1} flexWrap="nowrap">
        {friends.length === 0 ? (
          <EmptyImage
            lightSrc={emptyContactsImageLight}
            darkSrc={emptyContactsImageDark}
            translationKey="好友列表为空提示语句"
          />
        ) : (
          <GroupedVirtuoso
            style={generateOverflow(friendProfileDialog)}
            groupCounts={groupedFriends.groupsCount}
            groupContent={groupContentRenderer}
            fixedItemHeight={48}
            itemContent={itemContentRenderer}
          />
        )}
      </Grid>
    </>
  )
}
