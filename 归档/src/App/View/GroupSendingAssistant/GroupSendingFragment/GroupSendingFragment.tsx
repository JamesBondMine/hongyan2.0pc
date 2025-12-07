import { useClickAway, useToggle } from "ahooks"
import React, { useContext, useEffect, useMemo, useRef, useState } from "react"
import { useTranslation } from "react-i18next"

import { GroupSendingContextType, TypeOfUserListSideBar } from "~/App/View/GroupSendingAssistant/type"
import { Button, IconButton, SingleLineEllipsisGrid } from "~/components"
import { MEDIA_TYPE } from "~/constant"
import { IGroup, IUser } from "~/entities"
import { useGetUserDisplayName, useStopPropagation } from "~/hooks"
import { IMChatMessage_MessageType } from "~/proto/im_message"
import { FileUploadOrDownloadStatus } from "~/services/java/biz-sdk/FileService"
import { GroupSendingFragmentType, GroupSendingStatus } from "~/services/java/biz-sdk/type"
import { Grid } from "~/system"
import { useTheme } from "~/theme"
import { formatFilesize, getManyGroupChatsByIds, getManyUsersByIds } from "~/utils"

import { ReactComponent as MoreIcon } from "../../assets/icon-more.svg"
import { FileReview } from "../FileReview"
import { GroupSendingContext } from "../GroupSendingAssistant"

type GroupSendingFragmentProps = {
  record: GroupSendingFragmentType
  groupHairAssistant: boolean
  handleDelete: (record: GroupSendingFragmentType) => void
}
export const GroupSendingFragment: React.FC<GroupSendingFragmentProps> = ({
  record,
  groupHairAssistant,
  handleDelete,
}) => {
  const { t } = useTranslation()
  const {
    setVisibleOfUserListSideBar,
    setCurrentRecord,
    setTypeOfUserListSideBar,
    setVisibleOfAddGroupSendingSidebar,
  } = useContext(GroupSendingContext) as GroupSendingContextType

  const containerRef = useRef<HTMLDivElement>(null)
  const [showDeleteButton, { set: setVisibleOfDelButton }] = useToggle(false)
  const { theme } = useTheme()
  const onMoreClick = useStopPropagation(() => setVisibleOfDelButton(true))

  const onClickAway = () => setVisibleOfDelButton(false)
  const getUserDisplayName = useGetUserDisplayName()

  // const getUser = useGetUser()

  const wrapperRef = useRef<HTMLDivElement>(null)
  useClickAway(onClickAway, wrapperRef, ["contextmenu", "click"])

  const handleCheckList = useStopPropagation(() => {
    setTypeOfUserListSideBar?.(TypeOfUserListSideBar.NORMAL)
    setCurrentRecord(record)
    setVisibleOfUserListSideBar(true)
  })

  const handleCheckSendFailedList = useStopPropagation(() => {
    setTypeOfUserListSideBar?.(TypeOfUserListSideBar.FAILURE)
    setCurrentRecord(record)
    setVisibleOfUserListSideBar(true)
  })

  const sendAgain = (e: React.MouseEvent<Element, MouseEvent>) => {
    setCurrentRecord(record)
    setVisibleOfAddGroupSendingSidebar(e, true)
  }

  const body = JSON.parse(record.body)
  const { mtype } = record

  const isImage = useMemo(() => mtype === IMChatMessage_MessageType.ImageMessage, [mtype])
  const isVideo = useMemo(() => mtype === IMChatMessage_MessageType.VideoMessage, [mtype])
  const isText = useMemo(() => mtype === IMChatMessage_MessageType.TextMessage, [mtype])

  const fileObject = {
    name: body.name,
    type: isImage ? MEDIA_TYPE.IMAGE : isVideo ? MEDIA_TYPE.VIDEO : "",
    progress: 0,
    size: body.size,
    width: isImage ? body.width : body.cWidth,
    height: isImage ? body.height : body.cHeight,
    url: body.name,
    thumbnailPath: isImage ? body.iImg : body.cImg,
    duration: body.duration,
    status: FileUploadOrDownloadStatus.SUCCESS,
  }

  // const isSendingComplete = useMemo(() => record.status === GroupSendingStatus.SUCCESS, [record])

  const [userNames, setUserNames] = useState("")

  useEffect(() => {
    getUserNames()
  }, [record.userUidList])

  async function getUserNames() {
    try {
      // 获取全部对应用户
      const users = await getManyUsersByIds(record.userUidList)
      const usersMap: { [key: string]: IUser } = {}
      users?.map((user: IUser) => {
        usersMap[user.id] = user
      })

      // 获取全部对应群聊
      const groups = await getManyGroupChatsByIds(record.userUidList)
      const groupsMap: { [key: string]: IGroup } = {}
      groups?.map((group: IGroup) => {
        groupsMap[group.id] = group
      })

      const userNames = record.userUidList.reduce((accumulator, current, index) => {
        // 获取用户
        const user = usersMap[current]
        // 获取群组
        const group = groupsMap[current]

        if (user) {
          return (
            accumulator +
            (user ? `${getUserDisplayName(user)}${index === record.userUidList.length - 1 ? "" : "@_@"}` : "")
          )
        } else if (group) {
          return accumulator + (group ? `${group.name}${index === record.userUidList.length - 1 ? "" : "@_@"}` : "")
        }

        return accumulator
      }, "")

      const nameList = userNames.split("@_@").map((item) => {
        return item.length > 5 ? item.slice(0, 5) : item
      })

      setUserNames(nameList.join("；"))
    } catch (error) {
      console.log(error)
    }
  }

  return (
    <Grid bgcolor="groupSending.fragment.bgcolor" mt={12} borderRadius={8} p={20} ref={containerRef}>
      {/* title */}
      <Grid container justifyContent={"space-between"}>
        <Grid container>
          <Grid
            height={22}
            borderRadius={4}
            bgcolor={"primary.main"}
            container
            alignItems={"center"}
            color="groupSending.fragment.addButton.color"
            typography={"smaller"}
            px={10}
          >
            {record.label || t("新建群发选择用户和标签时不传label时的默认label")}
          </Grid>
          <Grid
            height={22}
            borderRadius={4}
            color="groupSending.fragment.secondColor"
            typography={"smaller"}
            px={10}
            container
            alignItems="center"
          >
            {t("群发助手收件人数量label", { count: record.totalCount || 0 })}
          </Grid>
        </Grid>
        <Grid position="relative">
          <IconButton iconNode={<MoreIcon />} onClick={onMoreClick} />
          {showDeleteButton ? (
            <Grid
              position={"absolute"}
              right={0}
              ref={wrapperRef}
              bgcolor={"groupSending.fragment.deleteButton.outerBgcolor"}
              p={10}
              borderRadius={8}
              border={1}
              borderColor="groupSending.fragment.borderColor"
              boxShadow={`groupSending.deleteButton.${theme.palette.mode}`}
            >
              <Button
                sx={{
                  backgroundColor: theme.palette.groupSending.fragment.deleteButton.bgcolor,
                  minWidth: "48px",
                  borderRadius: "4px",
                  color: theme.palette.groupSending.fragment.deleteColor,
                }}
                onClick={() => handleDelete(record)}
              >
                {t("删除")}
              </Button>
            </Grid>
          ) : null}
        </Grid>
      </Grid>
      {/* desc */}
      <Grid height={42} typography={"groupSendingFragment.checkList"} container justifyContent={"space-between"}>
        <SingleLineEllipsisGrid flex={1}>{userNames}</SingleLineEllipsisGrid>
        <Grid onClick={handleCheckList} color={"primary.main"} sx={{ cursor: "pointer" }}>
          {t("查看列表")}
        </Grid>
      </Grid>
      {/* content */}
      <Grid>
        <Grid container gap={10}>
          {isText ? (
            <Grid typography={"groupSendingFragment.content"} overflow="auto" textOverflow="ellipsis">
              {body.content}
            </Grid>
          ) : (
            <>
              <FileReview fileObject={fileObject} />
              <Grid
                typography={"smaller"}
                container
                direction={"column"}
                justifyContent={"flex-end"}
                height={68}
                alignSelf={"flex-end"}
              >
                {isImage || isVideo ? null : (
                  <>
                    <Grid mb={25} typography={"common"}>
                      {fileObject.name}
                    </Grid>
                    {fileObject?.size ? (
                      <Grid color="groupSending.fragment.secondColor">{formatFilesize(fileObject?.size)}</Grid>
                    ) : null}
                  </>
                )}
              </Grid>
            </>
          )}
        </Grid>
      </Grid>
      {/* bottom */}
      <Grid container mt={12} alignItems={"center"} justifyContent={"space-between"} flexWrap={"nowrap"}>
        <Grid typography={"smaller"} container gap={10} mt={10}>
          <Grid color={"groupSending.fragment.secondColor"}>
            {record.status === GroupSendingStatus.SUCCESS ? (
              <>
                <Grid>{t("发送完毕")}</Grid>
                {record.errorCount ? (
                  <Grid mt={5} container gap={10}>
                    <Grid>{t("群发助手发送失败数量label", { count: record.errorCount })}</Grid>
                    <Grid color={"primary.main"} sx={{ cursor: "pointer" }} onClick={handleCheckSendFailedList}>
                      {t("查看列表")}
                    </Grid>
                  </Grid>
                ) : null}
              </>
            ) : record.status === GroupSendingStatus.SENDING ? (
              <Grid>{t("正在发送")}</Grid>
            ) : (
              <Grid>{t("发送失败")}</Grid>
            )}
          </Grid>
        </Grid>
        {groupHairAssistant && (
          <Grid
            bgcolor={"primary.main"}
            typography={"groupSendingFragment.sendAgainButton"}
            color={"groupSending.reSendButton.color"}
            borderRadius={4}
            px={8}
            height={28}
            sx={{ cursor: "pointer" }}
            onClick={sendAgain}
          >
            {t("再发一条")}
          </Grid>
        )}
      </Grid>
    </Grid>
  )
}
