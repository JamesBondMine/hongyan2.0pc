import { format } from "date-fns"
import React, { useEffect, useMemo, useState } from "react"
import { useTranslation } from "react-i18next"

import { GroupNoticeAddEditModal } from "~/App/Popup/GroupAnnouncement/GroupNoticeAddEditModal"
import { Button, Modal, Card, EntityAvatar } from "~/components"
import { parseConversationId, User } from "~/entities"
import { useFlashToast, useGetGroupById, useGropAnnouncementContent } from "~/hooks"
import { groups } from "~/services"
import { GroupNoticeListResponseItem } from "~/services/java/biz-sdk/GroupService"
import { getGroupNoticeOne } from "~/services/java/groups"
import { session } from "~/session"
import { getGroupChatMembers, getUserById, useConversationModel, usePopupModel } from "~/StateManager"
import { closeGroupNoticeDetailsModal } from "~/StateManager/Popup/processor"
import { Grid, Box } from "~/system"

import { ReactComponent as CloseIcon } from "../assets/icon-close.svg"

interface IGroupNoticeDetailsProps {
  groupNoticeId?: number
  onClose?: (isRefresh?: boolean) => void
}

function GroupNoticeDetailsModal(props: IGroupNoticeDetailsProps) {
  const { groupNoticeId, onClose } = props
  const groupNoticeDetailsId = usePopupModel("openGroupNoticeDetailsModal")
  const [openEditModal, setOpenEditModal] = useState(false)
  const currentConversationId = useConversationModel("currentId")
  const [_, targetId] = parseConversationId(currentConversationId || "")

  const groupInfo = useGetGroupById(targetId)
  const flashToast = useFlashToast()
  const { t } = useTranslation()

  const [noticeDetails, setNoticeDetails] = useState<GroupNoticeListResponseItem>()
  const announcementContent = useGropAnnouncementContent(
    noticeDetails?.content || "",
    noticeDetails?.translateContent || "",
  )

  useEffect(() => {
    getGroupNoticeDetailsData()
  }, [])

  // 当前用户是否有权限新增编辑删除群公告
  const isAuthority = useMemo(() => {
    if (!groupInfo) return false

    return ["OWNER", "ADMIN"].includes(groupInfo.currentUserRole)
  }, [groupInfo])

  const userInfo = useMemo<User | undefined>(() => {
    if (!noticeDetails) {
      return undefined
    }

    const member = getGroupChatMembers(noticeDetails.noticeCreateUid)
    const nickname = noticeDetails.noticeCreateNickname
    // const friendUser = getUserById(noticeDetails.noticeCreateUid)
    //
    // if (member) {
    //   nickname = member.nickname || member.userNickname || noticeDetails.noticeCreateNickname
    // }
    //
    // if (session.userId !== noticeDetails.noticeCreateUid) {
    //   if (friendUser && friendUser.remarks) {
    //     nickname = friendUser.remarks
    //   }
    // }

    // return { ...(friendUser || member), remarks: nickname }
    return { ...member, remarks: nickname }
  }, [noticeDetails])

  async function getGroupNoticeDetailsData() {
    const noticeId = groupNoticeId || groupNoticeDetailsId

    if (noticeId && targetId) {
      const result = await getGroupNoticeOne({ groupId: targetId, noticeId })

      if (result) {
        setNoticeDetails(result)
      } else {
        flashToast(t("群公告已被删除"))
        onClose?.(true)
      }
    }
  }

  function onCloseModal() {
    onClose?.()
    closeGroupNoticeDetailsModal()
  }
  function onCloseEditModal(isAllClose = false) {
    setOpenEditModal(false)

    if (isAllClose) {
      onClose?.(true)
      closeGroupNoticeDetailsModal()
    }
  }

  // 删除
  async function onDelete() {
    const noticeId = groupNoticeId || groupNoticeDetailsId

    if (!groupInfo?.id || !noticeId) {
      return
    }

    try {
      const result = await groups.deleteGroupNotice(groupInfo.id, noticeId)
      console.log("=>(GroupNoticeDetailsModal.tsx:97) result", result)
      flashToast(t("删除成功"))
      onClose?.(true)
      closeGroupNoticeDetailsModal()
    } catch (e) {
      //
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
          sx={{
            backgroundColor: "conversationView.background",
            position: "relative",
            borderRadius: "8px",
            overflow: "hidden",
          }}
        >
          {/* 关闭按钮 */}

          <Box
            sx={{
              cursor: "pointer",
              position: "absolute",
              top: 16,
              right: 16,
              zIndex: 1,
              "&:hover": {
                opacity: 0.7,
              },
            }}
            onClick={onCloseModal}
          >
            <CloseIcon />
          </Box>

          {/* 标题区域 */}
          <Box
            py={20}
            sx={{
              typography: "entityCardTitle",
              color: "dialog.foregroundTitle",
              fontSize: "16px",
              textAlign: "center",
            }}
          >
            {t("群公告")}
          </Box>

          <Box pl={16}>
            <Card
              avatarNode={<EntityAvatar entity={userInfo} size={44} />}
              titleNode={
                <Box fontSize={14} color={"dialog.foregroundTitle"}>
                  {userInfo?.remarks}
                </Box>
              }
              contentNode={
                <Box fontSize={12} color={"dialog.foregroundContent"}>
                  {format(noticeDetails?.createTime || 0, "yyyy/MM/dd HH:mm")}
                </Box>
              }
            />
          </Box>

          {/* 公告内容区域 */}
          <Box
            mt={12}
            mx={16}
            py={8}
            px={16}
            sx={{
              flex: 1,
              backgroundColor: "common.background",
              borderRadius: "8px",
              overflowY: "auto",
            }}
          >
            {!!noticeDetails?.topStatus && (
              <Box
                mb={8}
                sx={{
                  backgroundColor: "outgoingMessageContent.background",
                  color: "outgoingMessageContent.foreground",
                  textAlign: "center",
                  borderRadius: "2px",
                  display: "inline-block",
                  padding: "0 12px",
                  lineHeight: "20px",
                  fontSize: "12px",
                }}
              >
                {t("置顶")}
              </Box>
            )}
            <Box
              sx={{
                fontSize: "14px",
                lineHeight: "20px",
                color: "dialog.foregroundTitle",
                whiteSpace: "pre-wrap",
                overflowWrap: "anywhere",
                wordBreak: "break-all",
              }}
            >
              {announcementContent}
            </Box>
          </Box>

          {/* 操作按钮区域 */}
          <Box
            my={20}
            sx={{
              height: "28px",
              display: "flex",
              gap: "24px",
              justifyContent: "center",
            }}
          >
            {isAuthority && (
              <Button
                sx={{
                  minWidth: "100px",
                  height: "28px",
                  fontSize: "14px",
                  border: "1px solid",
                  borderColor: "error.main",
                  backgroundColor: "common.background",
                  color: "error.main",
                }}
                onClick={onDelete}
              >
                {t("删除公告")}
              </Button>
            )}
            {isAuthority && (
              <Button
                sx={{
                  minWidth: "100px",
                  height: "28px",
                  fontSize: "14px",
                  border: "1px solid",
                  borderColor: "avatar.background",
                  backgroundColor: "common.background",
                  color: "avatar.background",
                }}
                onClick={() => setOpenEditModal(true)}
              >
                {t("编辑公告")}
              </Button>
            )}
          </Box>
        </Grid>
      </Modal>
      {groupInfo && openEditModal && noticeDetails && (
        <GroupNoticeAddEditModal groupInfo={groupInfo} editGroupNotice={noticeDetails} onClose={onCloseEditModal} />
      )}
    </Box>
  )
}

export default GroupNoticeDetailsModal
