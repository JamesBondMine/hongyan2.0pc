import { keyBy, merge, values } from "lodash"
import { useEffect, useMemo, useState } from "react"
import { useTranslation } from "react-i18next"
import { Virtuoso } from "react-virtuoso"

import { MobileActionTitle } from "~/components/MobileActionTitle"
import { useIsFriend } from "~/hooks"
import { FriendReqListResponseItem } from "~/services/java/biz-sdk/FriendService"
import { bizClient } from "~/services/java/clients"
import { updateInvitationsUnRead } from "~/services/java/invitations"
import { session } from "~/session"
import { useUserModel } from "~/StateManager"
import { Box, Grid, PopupAnchor } from "~/system"
import { generateOverflow, getAllInvitationsByHashKey, LocalInvitationType, updateManyInvitationIsRead } from "~/utils"

import emptyFriendsImageDark from "./assets/image-empty-friend-requests-dark.svg?url"
import emptyFriendsImageLight from "./assets/image-empty-friend-requests-light.svg?url"
import { EmptyImage } from "./EmptyImage"
import { MemoedFriendRequestsViewCard } from "./FriendRequestsViewCard"

// 每页加载数据
const pageSize = 50

/**
 * 好友邀请视图
 *
 * @returns 好友邀请视图节点
 */
export const FriendRequestsView: React.FC = () => {
  const { t } = useTranslation()
  const [anchor, setAnchor] = useState<PopupAnchor | undefined>()
  const isFriend = useIsFriend()
  // 是否更新列表
  const userInvitationsUpdateTime = useUserModel("userInvitationsUpdateTime")
  // 当前加载页码数
  const [currentPage, setCurrentPage] = useState(1)
  // 本地用户邀请数据
  const [localInvitationList, setLocalInvitationList] = useState<LocalInvitationType[]>()
  // 用户邀请列表
  const [invitationList, setInvitationList] = useState<FriendReqListResponseItem[]>()
  // 是否加载完毕
  const [isFinished, setIsFinished] = useState(false)

  // 加载更多
  const handleLoadMore = () => {
    if (isFinished) return

    setCurrentPage(currentPage + 1)
  }

  // 排序好友邀请数据
  const formateInvitations = useMemo(() => {
    if (!localInvitationList || !invitationList) return []

    const mergedInvitationList = values(
      merge(keyBy(invitationList, "hashKey"), keyBy(localInvitationList, "hashKey")),
    ).filter((i) => i.isDel !== 1)

    // 显示数据不够 30 条，加载下一页
    if (mergedInvitationList.length < 30) {
      handleLoadMore()
    }

    // console.log("合并更新后数据为", mergedInvitationList)

    return mergedInvitationList.sort((a, b) => new Date(b.sendTime).getTime() - new Date(a.sendTime).getTime())
  }, [invitationList, localInvitationList])

  // 分页获取好友邀请数据
  const loadPageInvitations = async (pageNumber: number) => {
    try {
      const { rows: invitations } = await bizClient.friend.friendReqListV2({
        pageNumber,
        pageSize,
      })

      if (!invitations || !invitations.length) {
        setIsFinished(true)

        return
      }

      if (invitations.length < pageSize) {
        setIsFinished(true)
      }

      // 当前分页触发已读
      await updateManyInvitationIsRead(invitations)
      // 更新未读数
      updateInvitationsUnRead()

      let newInvitations = invitations

      if (invitationList && invitationList.length) {
        newInvitations = [...invitationList, ...newInvitations]
      }

      // 设置列表数据
      setInvitationList(newInvitations)
    } catch (error) {
      console.log(error)
    }
  }

  // 本地好友邀请数据
  const loadLocalInvitations = async () => {
    if (!invitationList || !invitationList.length) return

    const hashKeys = invitationList.map((i) => i.hashKey)
    const localInvitations = await getAllInvitationsByHashKey(hashKeys)

    if (localInvitations) setLocalInvitationList(localInvitations)
  }

  // 加载本地数据
  useEffect(() => {
    loadLocalInvitations()
  }, [invitationList, userInvitationsUpdateTime])

  // 切换页码，加载更多数据
  useEffect(() => {
    if (!session.userId || isFinished) return

    loadPageInvitations(currentPage)
  }, [currentPage])

  return (
    <>
      <MobileActionTitle title={t("好友邀请视图标题")} backTo={"/contactBook"} />
      <Grid container={true} flexDirection="column" px={20} gap={20} flexGrow={1} flexWrap={"nowrap"}>
        {!formateInvitations?.length ? (
          <EmptyImage
            lightSrc={emptyFriendsImageLight}
            darkSrc={emptyFriendsImageDark}
            translationKey="好友邀请列表为空提示语句"
          />
        ) : (
          <Virtuoso
            style={generateOverflow(anchor)}
            data={formateInvitations}
            endReached={handleLoadMore}
            increaseViewportBy={300}
            defaultItemHeight={75}
            itemContent={(index, item) => (
              <Box px={4} py={18}>
                <MemoedFriendRequestsViewCard
                  key={item.id}
                  invitation={item}
                  onAnchorChange={setAnchor}
                  isFriend={isFriend}
                />
              </Box>
            )}
          />
        )}
      </Grid>
    </>
  )
}
