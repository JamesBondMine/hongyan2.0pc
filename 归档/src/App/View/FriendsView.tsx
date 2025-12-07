import { useGetState } from "ahooks"
import React, { PropsWithChildren, useEffect, useMemo, useRef, useState } from "react"
import { useTranslation } from "react-i18next"
import { useNavigate } from "react-router"
import { GroupedVirtuoso } from "react-virtuoso"

import { useCustomEventListener, UserCardDeleteEvent } from "~/App/Panel/friendGroups/event"
import { Divider, IconButton } from "~/components"
import { MobileActionTitle } from "~/components/MobileActionTitle"
import { ScrollSeekPlaceholder } from "~/components/virtuoso"
import { DEFAULT_FRIEND_ID } from "~/constant"
import { UserDisableStatus } from "~/entities"
import { fetchBlockListFriends } from "~/services/java/users"
import { session } from "~/session"
import { usePopupModel } from "~/StateManager"
import { Box, Grid } from "~/system"
import { generateOverflow, getUsersList } from "~/utils"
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
  <Box px={4} py={8}>
    <FriendsViewCard {...props} />
  </Box>
))

const Footer = () => <div style={{ padding: 10, textAlign: "center" }}>loading...</div>
/**
 * 好友管理视图
 *
 * @returns 好友管理视图节点
 */
export const FriendsView: React.FC = () => {
  const { t } = useTranslation()
  const friendProfileDialog = usePopupModel("friendProfileDialog")
  const navigate = useNavigate()

  const pageNo = useRef(1)
  const loading = useRef(false)
  const finished = useRef(false)
  const [isLoad, setIsLoad] = useState(false)
  const [isEmpty, setIsEmpty] = useState(false)
  const [list, setList, getList] = useGetState<any[]>([])

  useEffect(() => {
    // 更新黑名单，推送通知导致黑名单数据问题，需要重新更新
    fetchBlockListFriends()
    loadMore()
  }, [])

  // 由于分组数据由users状态树变更为组件数据，暂时通过evenBus解决事件通信问题，后期重构将此组件引入组件内部处理
  useCustomEventListener(UserCardDeleteEvent, async ({ detail }) => {
    setList(getList().filter((i) => i.id !== detail.id))
  })

  const onBlockListClick = () => {
    navigate("/contactBook/blockList")
  }

  const loadMore = async () => {
    if (loading.current || finished.current) {
      return
    }

    setIsLoad(true)
    loading.current = true
    const result = await getUsersList({
      pageNo: pageNo.current,
      pageSize: 200,
      where: {
        status: 1,
      },
      excludeNotIn: {
        id: [DEFAULT_FRIEND_ID.FILE_ASSISTANT, session.userId],
        disableStatus: [UserDisableStatus.ACCOUNT_CANCELLATIONS],
      },
      order: [["nicknameSort", "ASC"]],
    })

    if (result) {
      const data = result.data || []
      const currentList = list.concat(data)

      pageNo.current = pageNo.current + 1
      finished.current = 200 > data.length

      setList(currentList)
      setIsEmpty(currentList.length === 0)
    } else {
      setIsEmpty(pageNo.current === 1 && list.length === 0)
    }

    loading.current = false
    setIsLoad(false)
  }

  const groupedFriends = useMemo(() => groupUsersFun(list.filter((x) => x.id)), [list])

  return (
    <>
      <MobileActionTitle title={t("好友管理视图标题")} backTo={"/contactBook"}>
        <IconButton iconNode={<BlockListIcon />} onClick={onBlockListClick} iconColor="PRIMARY">
          <Grid color="primary.main">{t("黑名单")}</Grid>
        </IconButton>
      </MobileActionTitle>
      <Grid container={true} flexDirection="column" px={20} pt={15} gap={20} flexGrow={1} flexWrap="nowrap">
        {isEmpty ? (
          <EmptyImage
            lightSrc={emptyContactsImageLight}
            darkSrc={emptyContactsImageDark}
            translationKey="好友列表为空提示语句"
          />
        ) : (
          <GroupedVirtuoso
            style={generateOverflow(friendProfileDialog)}
            groupCounts={groupedFriends.groupsCount}
            groupContent={(index) => <MemoedGroupItem>{groupedFriends.groups[index]}</MemoedGroupItem>}
            fixedItemHeight={48}
            itemContent={(index) => (
              <MemoedFriendsViewCard key={groupedFriends.users[index].id} user={groupedFriends.users[index]} />
            )}
            endReached={loadMore}
            increaseViewportBy={200}
            components={{
              ScrollSeekPlaceholder: (item) => {
                if (item.type === "group") {
                  return <MemoedGroupItem>{groupedFriends.groups[item.index]}</MemoedGroupItem>
                }

                return <ScrollSeekPlaceholder height={55} style={{ padding: 0 }} />
              },
              Footer: isLoad ? Footer : undefined,
            }}
            scrollSeekConfiguration={{
              enter: (velocity) => Math.abs(velocity) > 1500,
              exit: (velocity) => Math.abs(velocity) < 10,
            }}
          />
        )}
      </Grid>
    </>
  )
}
