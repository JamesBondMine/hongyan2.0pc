import { useRequest } from "ahooks"
import { format } from "date-fns"
import React, { useMemo, useState, useCallback } from "react"
import { useTranslation } from "react-i18next"

import { EmptyChatView } from "~/App/View/EmptyChatView"
import { Button, Modal } from "~/components"
import { useGetGroupById, useGropAnnouncementContent } from "~/hooks"
import { GroupNoticeListResponseItem } from "~/services/java/biz-sdk/GroupService"
import { getGroupNotice } from "~/services/java/groups"
import { session } from "~/session"
import { getGroupChatMembers, getUserById } from "~/StateManager"
import { closeGroupAnnouncementListModal } from "~/StateManager/Popup/processor"
import { Grid, styled, Box } from "~/system"
import { EntityId } from "~/utils"

import { ReactComponent as AddIcon } from "../assets/icon-add.svg"
import { ReactComponent as CloseIcon } from "../assets/icon-close.svg"

import { GroupNoticeAddEditModal } from "./GroupNoticeAddEditModal"
import GroupNoticeDetailsModal from "./GroupNoticeDetailsModal"

interface IProps {
  groupId: EntityId
}
const AnnouncementList: React.FC<IProps> = (props) => {
  const { groupId } = props
  const { t } = useTranslation()

  const [openAddModal, setOpenAddModal] = useState(false)
  const [editGroupNotice, setEditGroupNotice] = useState<GroupNoticeListResponseItem>()
  const groupInfo = useGetGroupById(groupId)
  // 当前用户是否有权限新增编辑删除群公告
  const isAuthority = useMemo(() => {
    if (!groupInfo) return false

    return ["OWNER", "ADMIN"].includes(groupInfo.currentUserRole)
  }, [groupInfo])

  const [groupNoticeList, setGroupNoticeList] = useState<GroupNoticeListResponseItem[]>([])
  const [hasMore, setHasMore] = useState(true)

  const { loading, run, params } = useRequest(getGroupNotice, {
    defaultParams: [{ groupId, pageNumber: 1, pageSize: 10 }],
    onSuccess: (result) => {
      if (result.rows.length) {
        setGroupNoticeList((prevState) => [...prevState, ...result.rows])
        setHasMore(result.current < result.pages)
      } else {
        setHasMore(false)
      }
    },
  })

  const handleLoadMore = useCallback(() => {
    if (loading || !hasMore) return

    const nextPage = (params?.[0]?.pageNumber || 1) + 1
    run({ groupId, pageNumber: nextPage, pageSize: 10 })
  }, [groupId, hasMore, loading, run, params])

  function onClose() {
    closeGroupAnnouncementListModal()
  }

  function openEditNotice(item: GroupNoticeListResponseItem) {
    setEditGroupNotice(item)
  }

  function onCloseModal(isRefresh?: boolean) {
    setOpenAddModal(false)
    setEditGroupNotice(undefined)

    if (isRefresh) {
      setGroupNoticeList([])
      setHasMore(true)
      run({ groupId, pageNumber: 1, pageSize: 10 })
    }
  }

  return (
    <Box>
      <Modal
        maxWidth={420}
        boxSizing="border-box"
        style={{ transform: "translateX(-50%) translateY(-50%)", zIndex: 300 }}
      >
        <Grid
          container
          flexDirection="column"
          width="420px"
          height="464px"
          sx={{ backgroundColor: "conversationView.background" }}
        >
          <Grid container justifyContent="flex-end" alignItems="center" py={12} px={16}>
            <Box sx={{ cursor: "pointer" }} onClick={onClose}>
              <CloseIcon />
            </Box>
          </Grid>
          <Grid container justifyContent="space-between" alignItems="center" mb={8} px={16}>
            <Box color="entityCard.foregroundTitle">{t("群公告")}</Box>
            {isAuthority && (
              <Button
                color="PRIMARY"
                sx={{ padding: "0 10px", height: "28px", fontSize: "12px" }}
                onClick={() => setOpenAddModal(true)}
              >
                <Box sx={{ marginRight: "4px" }}>
                  <AddIcon fill="#FFFFFF" />
                </Box>
                {t("新建")}
              </Button>
            )}
          </Grid>

          <ListBox
            groupNoticeList={groupNoticeList}
            openEditGroupNotice={openEditNotice}
            onLoadMore={handleLoadMore}
            hasMore={hasMore}
            isLoadingMore={loading}
          />
        </Grid>
      </Modal>
      {groupInfo && openAddModal && <GroupNoticeAddEditModal groupInfo={groupInfo} onClose={onCloseModal} />}
      {editGroupNotice && <GroupNoticeDetailsModal groupNoticeId={editGroupNotice.noticeId} onClose={onCloseModal} />}
    </Box>
  )
}

export default AnnouncementList

interface IListProps {
  groupNoticeList: GroupNoticeListResponseItem[]
  openEditGroupNotice: (groupNoticeItem: GroupNoticeListResponseItem) => void
  onLoadMore: () => void
  hasMore: boolean
  isLoadingMore: boolean
}

function ListBox({ openEditGroupNotice, groupNoticeList, onLoadMore, hasMore, isLoadingMore }: IListProps) {
  const { t } = useTranslation()

  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const target = e.target as HTMLDivElement
    const { scrollTop, scrollHeight, clientHeight } = target

    // 当滚动到底部附近时触发加载更多
    if (scrollHeight - scrollTop - clientHeight < 50 && hasMore && !isLoadingMore) {
      onLoadMore()
    }
  }

  if (!groupNoticeList.length) {
    return (
      <Box sx={{ flex: "1" }}>
        <EmptyChatView translationKey={"暂无群公告"} bgcolor={"conversationView.background"} />
      </Box>
    )
  }

  return (
    <Grid
      container
      flexDirection="column"
      flexWrap={"nowrap"}
      gap={8}
      px={16}
      pb={20}
      sx={{ overflowY: "auto", flex: "1" }}
      onScroll={handleScroll}
    >
      {groupNoticeList.map((item) => {
        return <NoticeItem key={item.noticeId} item={item} openEditGroupNotice={openEditGroupNotice} />
      })}

      {/* 加载更多提示 */}
      {isLoadingMore && (
        <Grid container justifyContent="center" py={16}>
          <Box sx={{ color: "text.secondary", fontSize: "12px" }}>{t("加载中")}</Box>
        </Grid>
      )}

      {/* 没有更多数据提示 */}
      {!hasMore && groupNoticeList.length > 0 && (
        <Grid container justifyContent="center" py={16}>
          <Box sx={{ color: "text.secondary", fontSize: "12px" }}>{t("没有更多公告了")}</Box>
        </Grid>
      )}
    </Grid>
  )
}

const AnnouncementContentBox = styled(Box)(
  () => `
  font-size:14px;
  line-height:20px;
  display: -webkit-box;
  -webkit-line-clamp: 4; /* 显示3行 */
  -webkit-box-orient: vertical;
  overflow: hidden;
  overflow-wrap: anywhere;
  word-break: break-all;
`,
)

type INoticeItemProps = {
  item: GroupNoticeListResponseItem
  openEditGroupNotice: (groupNoticeItem: GroupNoticeListResponseItem) => void
}

function NoticeItem(props: INoticeItemProps) {
  const { item, openEditGroupNotice } = props
  const { t } = useTranslation()

  const { noticeCreateUid: userId, noticeCreateNickname: defaultNickname, content, translateContent } = item
  const announcementContent = useGropAnnouncementContent(content, translateContent)
  const nickname = useMemo(() => {
    // const member = getGroupChatMembers(userId)
    const nickname = defaultNickname

    // if (member) {
    //   nickname = member.nickname || member.userNickname || defaultNickname
    // }
    //
    // if (session.userId !== userId) {
    //   const friendUser = getUserById(userId)
    //
    //   if (friendUser && friendUser.remarks) {
    //     nickname = friendUser.remarks
    //   }
    // }

    return nickname
  }, [])

  return (
    <Grid
      container
      flexDirection="column"
      gap={8}
      borderRadius={8}
      onClick={() => {
        openEditGroupNotice(item)
      }}
      sx={{
        backgroundColor: "common.background",
        padding: "8px 12px 16px",
        cursor: "pointer",
        ":hover": { boxShadow: "0px 4px 12px 0px #00000014" },
      }}
    >
      <Grid
        container
        alignItems="center"
        typography="entityCardTitle"
        color=" dialog.foregroundContent"
        fontSize={"12px"}
        gap={8}
      >
        {!!item.topStatus && (
          <Box
            sx={{
              backgroundColor: "outgoingMessageContent.background",
              color: "outgoingMessageContent.foreground",
              textAlign: "center",
              padding: "0 12px",
              borderRadius: "2px",
              lineHeight: "20px",
            }}
          >
            {t("置顶")}
          </Box>
        )}
        <Box>{nickname}</Box>
        <Box sx={{ opacity: 0.6 }}>{format(item.createTime, "yyyy/MM/dd HH:mm")}</Box>
      </Grid>
      <AnnouncementContentBox typography="entityCardContent" color="entityCard.foregroundTitle">
        {announcementContent}
      </AnnouncementContentBox>
    </Grid>
  )
}
