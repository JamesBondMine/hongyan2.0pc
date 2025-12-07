import { useBoolean, useRequest, useThrottleFn, useToggle } from "ahooks"
import { cloneDeep } from "lodash"
import React, { useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react"
import { useTranslation } from "react-i18next"
import { useLocation, useNavigate, useParams } from "react-router"
import { useSearchParams } from "react-router-dom"

import { FileUpload } from "~/App/View/GroupSendingAssistant/FileUpload"
import { GroupSendingContext } from "~/App/View/GroupSendingAssistant/GroupSendingAssistant"
import { GroupSendingContextType } from "~/App/View/GroupSendingAssistant/type"
import { Button, MembersGrid, SideBar, SideBarProps, UserSelectModal } from "~/components"
import { MobileActionTitle } from "~/components/MobileActionTitle"
import { CustomSelect, StyledOption } from "~/components/Select"
import { DEFAULT_FRIEND_ID, MEDIA_TYPE } from "~/constant"
import { IGroupChat, IUser, Message, User } from "~/entities"
import { useGetUserDisplayName, useIsMobile, useStopPropagation } from "~/hooks"
import { CONVERSATION_TYPE } from "~/proto"
import { IMChatMessage_MessageType } from "~/proto/im_message"
import { groupSending } from "~/services"
import { FileUploadOrDownloadStatus } from "~/services/java/biz-sdk/FileService"
import { getGroupHairUserList } from "~/services/java/groupSending"
import { getSTSToken } from "~/services/java/oss"
import { session } from "~/session"
import { getCurrentConversationId, updateConversationDB } from "~/StateManager"
import { saveMessageOneDB } from "~/StateManager/Init/loadMessage"
import { useAppSelector, type RootState } from "~/store"
import { Grid, TextArea } from "~/system"
import { useTheme } from "~/theme"
import { EntityId, getManyGroupChatsByIds, getManyUsersByIds } from "~/utils"
import { generateDesensitizedContent } from "~/utils/generateDesensitizedContent"
import { LatestGroupSendingMessageType } from "~/utils/types"
import { useCurrentRoleConfigById } from "~/websocket/hooks/useCurrentUserRoleConfig"

type AddNewGroupSendingAssistantProps = Omit<SideBarProps, "children"> & { setIsScroll(val: boolean): void }

type FileUploadType = {
  name: string
  type: MEDIA_TYPE | string
  progress: number
  url: string
  thumbnailPath: string
  status: FileUploadOrDownloadStatus
  width: number
  height: number
  size: number
  length?: number
  duration?: number
}

const Container = ({
  show,
  isSingleMobileRoute,
  onClickAway,
  isPlatformMobile,
  children,
}: {
  children: ReactNode
  isSingleMobileRoute: boolean
  show?: boolean
  isPlatformMobile?: boolean
  onClickAway?: () => void
}) => {
  if (isSingleMobileRoute) {
    return <div style={{ width: "100%" }}>{children}</div>
  }

  // 再发一条小屏
  if (isPlatformMobile) {
    return (
      <SideBar
        show={show}
        sideBarType={true}
        onClickAway={() => {}}
        hiddenRight="-100%"
        sx={{ width: "100%" }}
        gridPadding={0}
      >
        <Grid sx={{ height: "100%" }} bgcolor={"groupSending.addSideBar.bgcolor"}>
          {children}
        </Grid>
      </SideBar>
    )
  }

  return (
    <SideBar
      gridPadding={0}
      show={show}
      sideBarType={true}
      onClickAway={onClickAway}
      sx={{ overflowY: "auto", width: 260 }}
    >
      <Grid sx={{ height: "100%" }} bgcolor={"groupSending.addSideBar.bgcolor"}>
        {children}
      </Grid>
    </SideBar>
  )
}

type SendSnapshot = {
  clientTempId: string
  at: number
  isText: boolean
  textValue: string
  file: null | {
    name?: string
    url?: string
    size?: number
    width?: number
    height?: number
    thumbnailPath?: string
    duration?: number
    length?: number
    type?: any
  }
}

/**新建群发
 *
 * @constructor
 */
const AddNewGroupSendingAssistantSide: React.FC<AddNewGroupSendingAssistantProps> = ({
  show,
  onClickAway,
  setIsScroll,
}) => {
  const { isPlatformMobile } = useAppSelector((state: RootState) => state.app)

  const { t } = useTranslation()
  const location = useLocation()
  const navigate = useNavigate()
  const routeParams = useParams()
  const [searchParams] = useSearchParams()
  const isMobile = useIsMobile()
  const { roleConfig: upFile } = useCurrentRoleConfigById("upFile")
  const { roleConfig: upImageVideoFile } = useCurrentRoleConfigById("upImageVideoFile")

  const selects = [
    {
      label: t("文本"),
      value: "1",
      show: true,
    },
    {
      label: `${t("图片")}/${t("视频")}`,
      value: "2",
      show: upImageVideoFile?.configValue,
    },
    {
      label: t("文件"),
      value: "3",
      show: upFile?.configValue,
    },
  ]

  // 是否为独立新建群发页面
  const isSingleMobileRoute = "/conversation/create-group-message" === location.pathname

  // 当前会话ID
  const conversationId = useMemo(() => {
    const currentConversationId = getCurrentConversationId()

    if (currentConversationId) {
      return currentConversationId
    }

    if (isSingleMobileRoute) {
      return searchParams.get("id") || ""
    } else if (routeParams.id) {
      return `${routeParams.type?.toUpperCase()}-${routeParams.id}`
    }

    return ""
  }, [routeParams.id, isSingleMobileRoute])

  const [labelId, setLabelId] = useState("")
  const { theme } = useTheme()

  const { currentRecord, setCurrentRecord, updateGroupSendingList } = useContext(
    GroupSendingContext,
  ) as GroupSendingContextType

  // const { runAsync: runOfCreateHairGroup } = useRequest(groupSending.createHairGroup, {
  //   manual: true,
  //   onSuccess: (result) => {
  //     setLabelId(result)
  //     setIsScroll(true)
  //   },
  // })

  const { runAsync: runOfCreateHairGroup } = useRequest(groupSending.createHairGroup, {
    manual: true,
    onSuccess: (result) => {
      setLabelId(result)
      setIsScroll(true)
      // ① 先把“发送当刻”的临时快照绑定到 labelId
      const snap = pendingSnapshotRef.current

      if (snap) {
        sendSnapshotRef.current.set(String(result), snap)
        pendingSnapshotRef.current = null
      } else {
        console.warn("[SEND][STEP1->STEP2] no pending snapshot to bind", { labelId: result })
      }

      // ② 再触发 labelId（这样 useEffect 里就能拿到快照了）
      setLabelId(result)
      setIsScroll(true)
    },
  })

  const [visibleOfSelectUserModal, { setLeft: closeAddModal, setRight: openAddModal }] = useToggle(false)
  const [visibleOfRemoveUserModal, { setLeft: closeRemoveModal, setRight: openRemoveModal }] = useToggle(false)
  const [errorMsgType, { setFalse, setTrue }] = useBoolean(false)
  const getUserDisplayName = useGetUserDisplayName()
  const [selectedUsers, setSelectedUsers] = useState<any[]>([])
  const [value, setValue] = useState<string>(selects[0].value)
  const [label, setLabel] = useState("")
  const [textValue, setTextValue] = useState("")

  const [fileObj, setFileObj] = useState<FileUploadType>()
  // 发送中锁，避免 Step1→Step2 期间用户切换类型/改文件
  const [isSending, setIsSending] = useState(false)
  // labelId -> 快照（最终关联）
  const sendSnapshotRef = useRef<Map<string, SendSnapshot>>(new Map())
  // Step1 点击时的临时快照，等 onSuccess 绑定到 labelId
  const pendingSnapshotRef = useRef<SendSnapshot | null>(null)

  const completeCallback = (params: FileUploadType) => {
    setFileObj(params)
  }

  const sliceMembers = useMemo(() => {
    return selectedUsers.slice(0, 6)
  }, [selectedUsers])

  const { run: handleSendStep1 } = useThrottleFn(
    async () => {
      if (!disabledOfSendButton) {
        const clientTempId = `${Date.now()}-${Math.random().toString(16).slice(2)}`
        const isTextSnapshot = value === selects[0].value
        const fileSnapshot = fileObj
          ? {
              name: fileObj.name,
              url: fileObj.url,
              size: fileObj.size,
              width: fileObj.width,
              height: fileObj.height,
              thumbnailPath: fileObj.thumbnailPath,
              duration: fileObj.duration,
              length: fileObj.length,
              type: fileObj.type,
            }
          : null
        pendingSnapshotRef.current = {
          clientTempId,
          at: Date.now(),
          isText: isTextSnapshot,
          textValue,
          file: fileSnapshot,
        }
        console.info("[SEND][STEP1] snapshot-temp", pendingSnapshotRef.current)
        setIsSending(true)

        await runOfCreateHairGroup({
          groupUidList: selectedUsers.filter((item) => item?.type === "GROUP").map((item) => item.targetId || item.id),
          userUidList: selectedUsers.filter((item) => item?.type !== "GROUP").map((item) => item.targetId || item.id),
          label: label,
        })
      }
    },
    { wait: 10000, leading: true },
  )

  const isText = useMemo(() => value === selects[0].value, [value])
  const handleSendStep2 = async () => {
    // === Step2：只使用发送当刻快照，不读当前可变 state ===
    const snap = sendSnapshotRef.current.get(String(labelId))

    if (!snap) {
      console.error("[SEND][STEP2] missing snapshot for labelId", labelId)
      setIsSending(false)

      return
    }

    const isTextSnap = snap.isText
    const sFile = snap.file
    const { width, height, url, size, thumbnailPath, duration, length, name, type } = sFile ?? {}
    // const { width, height, url, size, thumbnailPath, duration, length, name, type } = fileObj ?? {}
    type FileTypes = Record<string, { mtype: IMChatMessage_MessageType; body: LatestGroupSendingMessageType["body"] }>
    const ext = session.deviceType
    const fileTypes: FileTypes = {
      [MEDIA_TYPE.IMAGE]: {
        mtype: IMChatMessage_MessageType.ImageMessage,
        body: {
          ext,
          width,
          height,
          name: url,
          size,
          iImg: thumbnailPath,
        },
      },
      [MEDIA_TYPE.VIDEO]: {
        mtype: IMChatMessage_MessageType.VideoMessage,
        body: {
          ext,
          name: url,
          cImg: thumbnailPath,
          length: duration ?? length,
          cWidth: width,
          cHeight: height,
        },
      },
      default: {
        mtype: IMChatMessage_MessageType.FileMessage,
        body: {
          ext,
          size,
          name,
          path: url,
          type,
        },
      },
    }

    const textType = {
      mtype: IMChatMessage_MessageType.TextMessage,
      body: {
        ext,
        // content: generateDesensitizedContent(textValue),
        content: generateDesensitizedContent(snap.textValue),
      },
    }
    // const tempType =
    //   fileObj?.type !== MEDIA_TYPE.IMAGE && fileObj?.type !== MEDIA_TYPE.VIDEO ? "default" : fileObj?.type
    // const messageType = isText ? textType : fileTypes[tempType]
    const tempType =
      sFile?.type !== MEDIA_TYPE.IMAGE && sFile?.type !== MEDIA_TYPE.VIDEO ? "default" : (sFile?.type as string)
    const messageType = isTextSnap ? textType : fileTypes[tempType]

    if (!labelId) return

    const { mtype, body } = messageType
    const messageId = await groupSending.sendHairMessage({
      body: JSON.stringify(body),
      labelId: `${labelId}`,
      mtype,
    })

    const latestMessageTimestamp = Date.now()

    // if (conversationId) {
    //   const message: Message = {
    //     targetId: DEFAULT_FRIEND_ID.MASS_MAILING_ASSISTANT,
    //     type: "TEXT",
    //     recallStatus: 2,
    //     id: messageId,
    //     conversationId,
    //     fromUserId: "",
    //     body: { content: String(body.content || ""), ext: body?.ext || "", translate: "" },
    //     timestamp: latestMessageTimestamp,
    //     conversationType: CONVERSATION_TYPE.FRIEND,
    //   }

    //   console.log("message", message)
    //   await saveMessageOneDB(message)
    //   updateConversationDB(conversationId, {
    //     latestMessageTimestamp,
    //     latestMessageId: messageId,
    //   })
    // }

    console.log("body", body)

    if (conversationId) {
      let localType: Message["type"] = "TEXT"
      let localBody: any = {}
      switch (mtype) {
        case IMChatMessage_MessageType.TextMessage:
          localType = "TEXT"
          localBody = { content: String(body?.content || ""), ext: body?.ext || "", translate: "" }
          break
        case IMChatMessage_MessageType.ImageMessage:
          localType = "IMAGE"
          localBody = {
            url: (body as any)?.name || (body as any)?.url,
            thumbnail: (body as any)?.iImg,
            width: (body as any)?.width,
            height: (body as any)?.height,
            size: (body as any)?.size,
            ext: (body as any)?.ext || "",
          }
          break
        case IMChatMessage_MessageType.VideoMessage:
          localType = "VIDEO"
          localBody = {
            url: (body as any)?.name || (body as any)?.url,
            cover: (body as any)?.cImg,
            width: (body as any)?.cWidth,
            height: (body as any)?.cHeight,
            duration: (body as any)?.length,
            ext: (body as any)?.ext || "",
          }
          break
        case IMChatMessage_MessageType.FileMessage:
          localType = "FILE"
          localBody = {
            url: (body as any)?.path || (body as any)?.url,
            name: (body as any)?.name,
            size: (body as any)?.size,
            fileType: (body as any)?.type,
            ext: (body as any)?.ext || "",
          }
          break
        default:
          localType = "TEXT"
          localBody = { content: "", ext: (body as any)?.ext || "" }
      }
      const message: Message = {
        targetId: DEFAULT_FRIEND_ID.MASS_MAILING_ASSISTANT,
        type: localType,
        recallStatus: 2,
        id: messageId,
        conversationId,
        fromUserId: "",
        body: localBody,
        timestamp: latestMessageTimestamp,
        conversationType: CONVERSATION_TYPE.FRIEND,
      }
      await saveMessageOneDB(message)
      updateConversationDB(conversationId, {
        latestMessageTimestamp,
        latestMessageId: messageId,
      })
    }

    setLabelId("")
    onClickAway?.()

    setFileObj(undefined)
    updateGroupSendingList()

    // 小屏独立页面。操作完成需返回上一页
    if (isSingleMobileRoute) {
      navigate(-1)
    }

    sendSnapshotRef.current.delete(String(labelId))
    setIsSending(false)
  }

  const handleConfirmSelectUser = (selectedUsers: User[]) => {
    setSelectedUsers(selectedUsers)
    closeAddModal()
  }

  const handleConfirmRemoveUser = (removeUsers: User[]) => {
    const selectUserMap = new Map(selectedUsers.map((item) => [item.id, item]))
    removeUsers.forEach((item) => selectUserMap.delete(item.id))

    setSelectedUsers([...selectUserMap.values()])
    closeRemoveModal()
  }

  const disabledOfSendButton = useMemo(
    () => !selectedUsers.length || (isText && !textValue) || (!isText && !fileObj?.url),
    [fileObj?.url, isText, selectedUsers.length, textValue],
  )

  const handleChange = useStopPropagation((e, newValue) => {
    if (isSending) return // 发送中禁止切换类型，避免拿到错误 state

    // 选择附件上传的时候 更新 STSToken
    if (newValue === "2" || newValue === "3") {
      getSTSToken()
    }

    setValue(newValue as string)
  })

  const { run } = useRequest(getGroupHairUserList, {
    manual: true,
    debounceWait: 100,
    onSuccess: async (result) => {
      const { records } = result

      const userFilter = records.filter((item) => item.chatType === 0).map((item) => item.memberUid)
      const users = await getManyUsersByIds(userFilter as EntityId[])

      const groupFilter = records.filter((item) => item.chatType === 1).map((item) => item.memberUid)
      const groups = await getManyGroupChatsByIds(groupFilter as EntityId[])
      const groupsList = groups?.map((item) => ({ ...item, type: "GROUP" }))

      setSelectedUsers([...(users as IUser[]), ...(groupsList as IGroupChat[])])
    },
  })

  useEffect(() => {
    if (!show) {
      setSelectedUsers([])
      setTextValue("")
      setFileObj(undefined)
      setCurrentRecord(undefined)
      setLabel("")
      setIsSending(false)
      sendSnapshotRef.current.clear()
      pendingSnapshotRef.current = null
    } else {
      if (currentRecord) {
        setLabel(currentRecord.label)
        run({
          labelId: currentRecord.labelId,
          taskId: currentRecord.id,
          pageNumber: 1,
          pageSize: 5000, // 暂时写死
        })
      }
    }
  }, [show])

  useEffect(() => {
    labelId && handleSendStep2()
  }, [labelId])

  useEffect(() => {
    if (!label) return

    label.length > 20 ? setFalse() : setTrue()
  }, [label])

  return (
    <Container
      show={show}
      isSingleMobileRoute={isSingleMobileRoute}
      onClickAway={onClickAway}
      isPlatformMobile={isPlatformMobile}
    >
      <Grid px={16}>
        {isSingleMobileRoute ? (
          <MobileActionTitle isShowBack title={t("新建群发")} delta={-1} style={{ margin: 0 }} />
        ) : (
          <MobileActionTitle title={t("新建群发")} onBack={onClickAway} style={{ margin: 0 }} />
        )}

        {/* member list*/}
        <Grid>
          <Grid
            flexGrow={1}
            pt={27}
            sx={{ overflowY: "auto" }}
            borderBottom={1}
            borderColor="viewDivider.border"
            pb={12}
            maxHeight={200}
            overflow={"auto"}
          >
            <MembersGrid
              defaultSelected={[]}
              members={sliceMembers.map((user) => ({
                id: user.id,
                avatar: user.avatar,
                title: getUserDisplayName(user),
              }))}
              gap={20}
              onAdd={openAddModal}
              onRemove={() => {
                if (selectedUsers.length > 0) {
                  openRemoveModal()
                }
              }}
            />
          </Grid>
          {visibleOfSelectUserModal && (
            <UserSelectModal
              title={t("选择好友")}
              type="selectMemberAndGroup"
              defaultSelect={selectedUsers || []}
              onConfirm={handleConfirmSelectUser}
              onCancel={closeAddModal}
            />
          )}
          {visibleOfRemoveUserModal && (
            <UserSelectModal
              title={t("移除好友")}
              type="deleteMember"
              users={selectedUsers || []}
              onConfirm={handleConfirmRemoveUser}
              onCancel={closeRemoveModal}
            />
          )}
        </Grid>
        {/* send content type: text|file */}
        <Grid>
          <CustomSelect
            value={value}
            onChange={(e, newValue) => handleChange(e, newValue)}
            style={{
              marginTop: isMobile ? "10px" : "20px",
              marginBottom: "10px",
              width: "100%",
              minWidth: "unset",
              height: 29,
              lineHeight: "29px",
              borderRadius: 4,
              backgroundColor: "groupSending.addSideBar.bgcolor",
            }}
          >
            {selects
              .filter((x) => x.show)
              .map((item) => {
                return (
                  <StyledOption
                    key={item.value}
                    value={item.value}
                    style={{
                      listStyleType: "none",
                      height: 29,
                      width: "220px",
                      minWidth: "unset",
                      ...(item.value == value ? { pointerEvents: "none" } : {}),
                    }}
                  >
                    {item.label}
                  </StyledOption>
                )
              })}
          </CustomSelect>
          <Grid>
            {/* 文本*/}
            {isText ? (
              <Grid>
                <TextArea
                  maxLength={2000}
                  value={textValue}
                  sx={{
                    border: `1px solid ${theme.palette.divider.border}`,
                    color: theme.palette.groupSending.addTextColor,
                    width: "100%",
                    height: "236px",
                    borderRadius: "4px",
                    padding: "8px 12px",
                    boxSizing: "border-box",
                    fontSize: isMobile ? "12px" : "14px",
                    fontWeight: "normal",
                    display: "block",
                    "&::placeholder": {
                      fontSize: isMobile ? "12px" : "14px",
                      fontWeight: isMobile ? "lighter" : "normal",
                    },
                  }}
                  placeholder={t("粘贴或输入需要发送的内容")}
                  onChange={(e) => setTextValue(e.target.value)}
                />
              </Grid> // 附件
            ) : (
              <FileUpload completeCallback={completeCallback} acceptType={value === "2" ? "image/*,video/*" : "file"} />
            )}
          </Grid>
          <TextArea
            value={label}
            maxLength={16}
            sx={{
              border: `1px solid ${theme.palette.divider.border}`,
              color: theme.palette.groupSending.addTextColor,
              marginTop: "10px",
              width: "100%",
              height: "38px",
              borderRadius: "4px",
              padding: "8px 12px",
              boxSizing: "border-box",
              fontSize: isMobile ? "12px" : "14px",
              fontWeight: "normal",
              "&::placeholder": {
                fontSize: isMobile ? "12px" : "14px",
                fontWeight: isMobile ? "lighter" : "normal",
              },
            }}
            placeholder={t("设置群发标签（非必填）")}
            onChange={(e) => setLabel(e.target.value)}
          />
          {!errorMsgType && (
            <Grid
              sx={{
                color: theme.palette.error.main,
                fontSize: "12px",
              }}
            >
              {t("限制输入文字不超过20个字")}
            </Grid>
          )}
          <Grid />
        </Grid>
      </Grid>
      <Grid height={52} />
      <Grid>
        <Button
          onClick={handleSendStep1}
          disabled={disabledOfSendButton}
          sx={{
            width: "100%",
            position: "absolute",
            bottom: 0,
            zIndex: 10,
            boxShadow: theme.palette.groupSending.sendButton.boxShadow,
            height: 52,
            backgroundColor: theme.palette.groupSending.sendButton.bgcolor,
            color: theme.palette.primary.main,
            ":disabled": {
              opacity: 1,
              cursor: "not-allowed",
            },
          }}
        >
          {t("立即发送")}
        </Button>
      </Grid>
    </Container>
  )
}

export const AddNewGroupSendingAssistant = React.memo(AddNewGroupSendingAssistantSide)
