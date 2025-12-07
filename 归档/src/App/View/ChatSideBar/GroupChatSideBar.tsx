import { EntityId } from "@reduxjs/toolkit"
import { useMount, useSize, useToggle } from "ahooks"
import { isNil } from "lodash"
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { useTranslation } from "react-i18next"
import Storage from "store"

import { ReactComponent as ExpandIcon } from "~/App/View/assets/icon-expand.svg"
import { ReactComponent as QrcodeIcon } from "~/App/View/assets/icon-qrcode.svg"
import { MessageOperationsGroup } from "~/App/View/ChatSideBar/MessageOperationsGroup"
import QrCodeView from "~/App/View/QrCodeView"
import {
  ConfirmationModal,
  Dialog,
  EntityAvatar,
  GroupMemberClearModal,
  IconButton,
  Input,
  MembersGrid,
  MenuItem,
  Modal,
  UserSelectModal,
} from "~/components"
import { AvatarCropping } from "~/components/AvatarCropping"
import { OssStorage } from "~/constant"
import { Conversation, EntityPopup, Group, User } from "~/entities"
import {
  useCurrentUser,
  useFetchGroup,
  useFlashToast,
  useGetAllGroupMembers,
  useGropAnnouncementContent,
  useQuitGroup,
  useStopPropagation,
} from "~/hooks"
import { CONVERSATION_TYPE, SelectMember } from "~/proto"
import { groups } from "~/services"
import { SCAN_TYPE } from "~/services/java/biz-sdk/SystemService"
import { bizClient } from "~/services/java/clients"
import { session } from "~/session"
import { groupModule, popupModule, setGroupNoticeDialog, updateConversationDB, updateMembers } from "~/StateManager"
import { openGroupAnnouncementListModal } from "~/StateManager/Popup/processor"
import { useAppSelector } from "~/store"
import { Grid, Label, PopupAnchor } from "~/system"
import {
  convertHEICtoPNG,
  filterUsersNoFileAndDisable,
  getGeometry,
  getRecursionAllUsers,
  getRoleNumber,
} from "~/utils"
import { isShowErrorMessage } from "~/utils/service"
import { useCurrentRoleConfigById } from "~/websocket/hooks/useCurrentUserRoleConfig"

export type GroupChatSideBarProps = {
  currentConversation: Conversation
  group: Group
  // groupMembers?: {
  //   currentUserMember?: GroupMember
  //   members: GroupMember[]
  // }
  onGroupMemberListClick: () => void
  sideBarRef: React.RefObject<HTMLDivElement>
  muteGroupRunLoading: boolean
  groupDoNotDisturbed: boolean
  groupStickToTop: boolean
  stickToTopRunLoading: boolean
  doNotDisturbRunLoading: boolean
  onClearMessage: () => void
  onShowGroupManagePanel: () => void
  onDoNotDisturbChange: (event: React.ChangeEvent<HTMLInputElement>) => void
  onStickToTopChange: (event: React.ChangeEvent<HTMLInputElement>) => void
}

export const GroupChatSideBar: React.FC<GroupChatSideBarProps> = ({
  currentConversation,
  group,
  // groupMembers,
  onGroupMemberListClick,
  onDoNotDisturbChange,
  sideBarRef,
  onStickToTopChange,
  groupDoNotDisturbed,
  groupStickToTop,
  stickToTopRunLoading,
  doNotDisturbRunLoading,
  onClearMessage,
  onShowGroupManagePanel,
}) => {
  const flashToast = useFlashToast()
  const { t } = useTranslation()
  const { isPlatformMobile } = useAppSelector((state) => state.app)
  // const friends = useFriends()
  // 更新群组信息
  const fetchGroup = useFetchGroup()
  // 退出群聊
  const [
    showQuitGroupConfirmationModal,
    { setLeft: closeQuitGroupConfirmationModal, setRight: openQuitGroupConfirmationModal },
  ] = useToggle(false)

  const updateQrCode = async () => {
    if (!group) return

    const groupId = group.id
    const groupInfo = {
      name: group.name,
      id: groupId,
      groupId: groupId,
      userId: session.userId,
      extra: "TODO: add qrcode link",
    }
    const res = await bizClient.system.generateScanContent(JSON.stringify(groupInfo), SCAN_TYPE.JOIN_GROUP)
    setGroupQrCode(res?.content)
    setGroupQrCodeExpireTime(res?.expireTime)
  }

  // 查看群组二维码
  const [groupQrCode, setGroupQrCode] = useState("")
  const [groupQrCodeExpireTime, setGroupQrCodeExpireTime] = useState<number>()
  const [qrcodeAnchor, setQrcodeAnchor] = useState<PopupAnchor | null>(null)
  const { width } = useSize(document.querySelector("body")) || {}
  useEffect(() => {
    setQrcodeAnchor(null)
  }, [width])

  const [users, setUsers] = useState<User[]>([])
  const announcementContent = useGropAnnouncementContent(
    group.announcement?.content || "",
    group.announcement?.translateContent || "",
  )

  // 点击群公告和设置群公告
  const onAnnouncement = useCallback(
    (id: EntityId | undefined) => () => {
      if (id === undefined) {
        return
      }

      openGroupAnnouncementListModal(group.id)
    },
    [group],
  )

  const quitGroup = useQuitGroup(group, currentConversation)

  const onGroupQuit = useCallback(async () => {
    await quitGroup()
    closeQuitGroupConfirmationModal()
  }, [quitGroup, currentConversation?.id, closeQuitGroupConfirmationModal])

  useMount(updateQrCode)

  const onGroupNameInputChange = useCallback(
    ({ target: { value } }: React.ChangeEvent<HTMLInputElement>) => setGroupNameInputValue(value),
    [],
  )
  // 打开 group sidebar 的时候必然是在当前会话中，所以 groupid 不需要从外部传入
  // const rawGetGroupMembers = useRawGetGroupMembers()
  const currentConversationId = useMemo(() => {
    return currentConversation.id
  }, [currentConversation])
  // 拉取当前群所有成员信息
  const rawGetGroupMembers = useGetAllGroupMembers(currentConversationId)
  const groupMembers = useMemo(() => {
    if (rawGetGroupMembers) {
      return {
        currentUserMember: rawGetGroupMembers.find((member) => member.id === session.userId),
        members: rawGetGroupMembers,
      }
    }
  }, [rawGetGroupMembers])
  const defaultSelectMembers = useMemo(
    () =>
      groupMembers?.members
        ?.filter((member) => member.id !== session.userId)
        .map((item) => ({
          remarks: item.remarks,
          avatar: item.avatar,
          username: item.nickname,
          nickname: item.userNickname,
          id: item.id,
        })) || [],
    [groupMembers?.members],
  )

  // 是否是管理员或群主
  const isAdminOrOwner = useMemo(() => group.currentUserRole !== "MEMBER", [group.currentUserRole])
  const sliceMembers = useMemo(() => {
    return groupMembers?.members.slice(0, isAdminOrOwner ? 6 : 7) as SelectMember[]
  }, [isAdminOrOwner, groupMembers])

  // 编辑群昵称
  const currentUserMember = useMemo(() => groupMembers?.currentUserMember, [groupMembers?.currentUserMember])
  const [groupNicknameInputValue, setGroupNicknameInputValue] = useState<string>("")
  const onGroupNicknameChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setGroupNicknameInputValue(e.target.value)
  }, [])

  const onGroupNicknameEdit: React.FocusEventHandler<HTMLInputElement> = async (e) => {
    if (!group) {
      return
    }

    const groupNickNameValue = e.target.value?.replace(/'/g, "") ?? ""

    if (!groupNickNameValue) {
      setGroupNicknameInputValue(currentUserMember?.nickname || currentUserMember?.userNickname || "")

      return
    }

    if (groupNickNameValue !== currentUserMember?.nickname) {
      try {
        await groups.updateGroupNickname(group.id, groupNickNameValue)
        groupModule.dispatch(
          updateMembers(groupId, {
            memberIds: [currentUserMember?.id as EntityId],
            properties: { nickname: groupNickNameValue },
          }),
        )
      } catch (error) {
        console.log(error)
      }
    }
  }
  useEffect(() => {
    if (currentUserMember) {
      setGroupNicknameInputValue(currentUserMember?.nickname || currentUserMember?.userNickname || "")
    }
  }, [currentUserMember])

  // 邀请成员
  const [showInviteMembersModal, { setLeft: closeInviteMembersModal, setRight: openInviteMembersModal }] =
    useToggle(false)
  // 开启群邀请后成员群邀请确认弹框
  const [
    showGroupInvitationConfirmModal,
    { setLeft: closeGroupInvitationConfirmModal, setRight: openGroupInvitationConfirmModal },
  ] = useToggle(false)
  // 群邀请确认弹框邀请人员
  const [groupInvitationConfirmValue, setGroupInvitationConfirmValue] = useState<User[]>([])
  // 邀请成员数据
  const [friendsArray, setFriendsArray] = useState<User[]>([])
  // 开启弹窗加载数据
  useEffect(() => {
    if (showInviteMembersModal) {
      getAllInviteMembers()
    }
  }, [showInviteMembersModal])

  // 编辑群组名称
  const [groupNameEditing, { setLeft: disableGroupNameEditing, setRight: enableGroupNameEditing }] = useToggle(false)
  const [inputValue, setGroupNameInputValue] = useState(group?.name || "")
  const onGroupNameClick = useStopPropagation(() => {
    enableGroupNameEditing()
    group?.name && setGroupNameInputValue(group.name)
  })
  const onClickClearInput = useCallback(() => {
    setGroupNameInputValue("")
  }, [])
  const onGroupNameEdit = useCallback(async () => {
    if (group && inputValue && inputValue !== group.name) {
      await groups.updateGroupName(group.id, inputValue)
      await fetchGroup(group.id)

      if (currentConversation) {
        updateConversationDB(currentConversation.id, { name: inputValue })
      }
    }

    disableGroupNameEditing()
  }, [group, inputValue, disableGroupNameEditing, fetchGroup])
  const HTTP_NETWORK = Storage.get(OssStorage.HTTP_NETWORK)
  const initAppData = HTTP_NETWORK?.data || null

  const [avatarCroppModel, setAvatarCroppModel] = useState<File>()
  const groupAvatarFileInput = useRef<HTMLInputElement>(null)
  // 上传群组头像
  const onUpdateGroupAvatarInputChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const newFile = e.target.files?.item(0)

      if (group && newFile) {
        convertHEICtoPNG(newFile)
          .then((result) => {
            setAvatarCroppModel(result)
          })
          .catch(() => {
            flashToast(t("上传失败"))
          })
      }
    },
    [fetchGroup, group],
  )
  const handleCloseUpdateAvatarModal = () => {
    if (groupAvatarFileInput.current) {
      groupAvatarFileInput.current.value = ""
    }

    setAvatarCroppModel(undefined)
  }
  const onUpdateAvatar = useCallback(async (avatar: File) => {
    await groups.updateGroupAvatar(group.id, avatar)
    await fetchGroup(group.id)
  }, [])

  const onQrcodeClick = useCallback((e: React.MouseEvent<HTMLButtonElement, MouseEvent>) => {
    e.stopPropagation()
    const geometry = getGeometry(sideBarRef)

    if (geometry) {
      const { left, top } = geometry
      setQrcodeAnchor((anchor) => (anchor ? null : { anchorX: left - 8, anchorY: top }))
    }
  }, [])

  const currentUser = useCurrentUser()

  // 移除群成员
  const [showRemoveMembersModal, { setLeft: closeRemoveMembersModal, setRight: openRemoveMembersModal }] =
    useToggle(false)
  // 移除群成员
  const [
    showRemoveMembersConfirmModal,
    { setLeft: closeRemoveMembersConfirmModal, setRight: openRemoveMembersConfirmModal },
  ] = useToggle(false)

  const invitableMembers = useMemo(() => {
    // 过滤当前用户以及比当前权限高的用户
    const filterMembers = groupMembers?.members.filter(
      (member) => member.id !== session.userId && getRoleNumber(member.role) < getRoleNumber(group.currentUserRole),
    )

    return filterMembers as unknown as User[]
  }, [groupMembers, currentUser])

  // 从角色中判断 是否允许创建群聊
  const { roleConfig: showGroupPersonNum } = useCurrentRoleConfigById("showGroupPersonNum")
  const { roleConfig: groupSecurity } = useCurrentRoleConfigById("groupSecurity")
  // const onGroupMemberListClickWithoutPropagation = useStopPropagation(
  //   blockOperationWhileLoading(onGroupMemberListClick),
  // )
  const onGroupMemberListClickWithoutPropagation = useStopPropagation(onGroupMemberListClick)

  // onlyAllowAdminViewGroupPersonCount仅允许群管理查看群人数 (默认开启，关闭后所有群内成员都可查看群人数)
  // showGroupPersonNum允许查看群人数 (默认关闭，开启后本角色可查看所有群的群人数，优先级高于全局功能设置处“仅允许群管理查看群人数”)
  // isPrivateChat群私密开关，开启后无法查看其他成员资料
  // groupSecurity允许查看群成员资料（默认关闭，开启后即使某群“群私密”开启了也允许本角色人员查看该群内其他成员资料）

  // 查看群人数权限：1、群管理；2、允许查看群人数（开启）；3、仅允许群管理查看群人数（关闭）
  const viewGroupMembresCountAuth =
    isAdminOrOwner || showGroupPersonNum?.configValue || initAppData?.onlyAllowAdminViewGroupPersonCount !== "1"
  // 查看群成员列表权限：1、群管理；2、允许查看群成员资料（开启）；3、群私密（关闭）
  const viewGroupMembresListAuth = isAdminOrOwner || groupSecurity?.configValue || !group.isPrivateChat

  // 群成员列表 按钮
  const groupMembersIconButton = () => {
    if (viewGroupMembresCountAuth || viewGroupMembresListAuth) {
      return (
        <IconButton
          iconNode={viewGroupMembresListAuth ? <ExpandIcon /> : null}
          reverse={true}
          sx={{
            color: "text.foreground",
            typography: "smaller",
            cursor: viewGroupMembresListAuth ? "pointer" : "default",
          }}
          onClick={viewGroupMembresListAuth ? onGroupMemberListClickWithoutPropagation : () => {}}
        >
          {viewGroupMembresCountAuth &&
            t(`成员人数格式化_${group.memberCount === 1 ? "单数" : "复数"}`, {
              count: group.memberCount,
            })}
        </IconButton>
      )
    }

    return null
  }

  const groupId = useMemo(() => {
    return group.id
  }, [group])

  const groupInvitationFn = useCallback(
    async (users: Array<User & { targetId?: string }>, inviteDesc?: string) => {
      const members = users.filter(
        (usersItem) => !groupMembers?.members.some((invitableMembersItem) => invitableMembersItem.id === usersItem.id),
      )
      try {
        const memberIds = members.map(({ id, targetId }) => targetId || id)
        await groups.inviteGroupMembers(group.id, memberIds, inviteDesc)
        // 更新群用户
        // const formateAllMembersObj = getMembersArrToObj(members as IGroupChatMember[])
        // groupModule.dispatch(setMembers(group.id, {}, true))
        await fetchGroup()
      } catch (error: any) {
        if (isShowErrorMessage(error)) {
          flashToast(error.message)
        }
      }
    },
    [flashToast, group.id, groupMembers?.members],
  )

  const onCancelMemberClear = () => {
    closeRemoveMembersConfirmModal()
  }

  const onConfirmMemberClear = useCallback(async () => {
    closeRemoveMembersConfirmModal()
    closeRemoveMembersModal()
  }, [flashToast, group, currentConversation])

  const onMemberRemove = (users: User[]) => {
    setUsers(users)
    openRemoveMembersConfirmModal()
  }

  const onInviteMembers = useCallback(
    async (users: User[]) => {
      if (!group) return

      closeInviteMembersModal()

      // 打开群邀请确认弹框，如果不是管理员/群主
      if (!isAdminOrOwner && group.isNeedVerify) {
        setGroupInvitationConfirmValue(users)
        openGroupInvitationConfirmModal()

        return
      }

      await groupInvitationFn(users)
    },
    [group, closeInviteMembersModal, isAdminOrOwner, groupInvitationFn, openGroupInvitationConfirmModal],
  )

  const onInvitationConfirmMembers = useCallback(async () => {
    if (!group || !groupInvitationConfirmValue.length) return

    closeGroupInvitationConfirmModal()
    await groupInvitationFn(
      groupInvitationConfirmValue,
      document.querySelector<HTMLTextAreaElement>("#textarea_inviteDesc")?.value,
    )
  }, [group, groupInvitationConfirmValue, closeGroupInvitationConfirmModal, groupInvitationFn])

  const handleKeyPress = (event: { key: string }) => {
    if (event.key === "Enter") {
      onGroupNameEdit()
      // disableGroupNameEditing()
    }
  }
  const handleGroupManageClick = useStopPropagation(onShowGroupManagePanel)

  // 加载所有好友列表
  async function getAllInviteMembers() {
    try {
      const usersRes = await getRecursionAllUsers()

      if (!usersRes) return setFriendsArray([])

      const filterRes = filterUsersNoFileAndDisable(usersRes)

      return setFriendsArray(filterRes)
    } catch (error) {
      return setFriendsArray([])
    }
  }

  // 加载群成员时，阻止群成员操作
  function blockOperationWhileLoading(callback: () => void) {
    return () => {
      if (isNil(group.loadingGroupMember) || group.loadingGroupMember) {
        return flashToast(t("群成员加载中"))
      }

      callback()
    }
  }

  return (
    <>
      <MenuItem width="100%" paddingTop={10}>
        <Grid
          container
          flexWrap="nowrap"
          alignItems="center"
          gap={10}
          width="100%"
          color="common.foreground"
          typography="common"
        >
          <Label sx={{ display: "flex", cursor: isAdminOrOwner ? "pointer" : "default" }}>
            <EntityAvatar flexShrink={0} entity={group} size={40} type={CONVERSATION_TYPE.GROUP} />
            {isAdminOrOwner ? (
              <input
                style={{ display: "none" }}
                accept="image/*"
                multiple={false}
                type="file"
                ref={groupAvatarFileInput}
                onChange={onUpdateGroupAvatarInputChange}
              />
            ) : null}
          </Label>
          <>
            {groupNameEditing && isAdminOrOwner ? (
              <Input
                onClickClearInput={onClickClearInput}
                sx={{ "& input": { color: "common.foreground", typography: "common", width: "100%" } }}
                autoFocus={true}
                bordered={true}
                clearable={true}
                value={inputValue}
                onChange={onGroupNameInputChange}
                onClickAway={onGroupNameEdit}
                onKeyDown={handleKeyPress}
              />
            ) : (
              <Grid
                width="100%"
                sx={{ cursor: "pointer" }}
                overflow="hidden"
                whiteSpace="nowrap"
                textOverflow="ellipsis"
                title={group?.name}
                onClick={onGroupNameClick}
              >
                {group?.name}
              </Grid>
            )}
          </>
          {/* 群二维码 */}
          {!!group.isShowQrCode && <IconButton iconNode={<QrcodeIcon />} onClick={onQrcodeClick} />}
        </Grid>
      </MenuItem>
      {/* 群成员 */}
      <MenuItem captionNode={t("群成员")} captionAddonNode={groupMembersIconButton()} gap={12}>
        {sliceMembers && (
          <MembersGrid
            members={sliceMembers}
            rowGap={12}
            columnGap={20}
            width="100%"
            onAdd={openInviteMembersModal}
            onRemove={isAdminOrOwner ? openRemoveMembersModal : undefined}
            // onAdd={blockOperationWhileLoading(openInviteMembersModal)}
            // onRemove={isAdminOrOwner ? blockOperationWhileLoading(openRemoveMembersModal) : undefined}
          />
        )}
        {/* SIGN-群聊邀请好友 */}
        {showInviteMembersModal && (
          <UserSelectModal
            isShowDefaultSelect={false}
            type="selectMember"
            title={t("邀请好友对话框标题")}
            defaultSelect={defaultSelectMembers as User[]}
            maxCount={500}
            onConfirm={onInviteMembers}
            onCancel={closeInviteMembersModal}
          />
        )}
        {showGroupInvitationConfirmModal && (
          <ConfirmationModal onConfirm={onInvitationConfirmMembers} onCancel={closeGroupInvitationConfirmModal}>
            {t("群邀请确认弹框文案")}
            <textarea
              id="textarea_inviteDesc"
              placeholder={t("请输入邀请理由")}
              style={{
                background: "#eee9",
                padding: 10,
                marginTop: 10,
                borderRadius: 10,
                width: "100%",
                height: "7em",
                boxSizing: "border-box",
              }}
            />
          </ConfirmationModal>
        )}
        {showRemoveMembersModal && (
          <UserSelectModal
            title={t("移除群成员对话框标题")}
            type="deleteMember"
            users={invitableMembers}
            onConfirm={onMemberRemove}
            onCancel={closeRemoveMembersModal}
          />
        )}
        {showRemoveMembersConfirmModal && (
          <GroupMemberClearModal users={users} onConfirm={onConfirmMemberClear} onCancel={onCancelMemberClear} />
        )}
      </MenuItem>
      {/* 群公告 */}
      {(announcementContent || isAdminOrOwner) && (
        <MenuItem captionNode={t("群公告")} onClick={onAnnouncement(group.id)}>
          <Grid container flexWrap="nowrap" width="100%" sx={{ cursor: "pointer" }}>
            <Grid flexGrow={1} textOverflow="ellipsis" overflow={"hidden"} whiteSpace="nowrap">
              {announcementContent || t("群公告占位符")}
            </Grid>
            <Grid flexShrink={0}>
              <ExpandIcon />
            </Grid>
          </Grid>
        </MenuItem>
      )}
      {/* 群昵称 */}
      <MenuItem captionNode={t("我的群昵称")}>
        <Input
          // clearable={true}
          value={groupNicknameInputValue}
          placeholder={t("编辑群昵称占位符")}
          onBlur={onGroupNicknameEdit}
          onChange={onGroupNicknameChange}
          sx={{ px: 0, "& input": { color: "text.foreground", p: 0 } }}
          // isOnlyChangeValue={true}
        />
      </MenuItem>
      {/* 群管理 */}
      {isAdminOrOwner && (
        <MenuItem>
          <IconButton
            iconNode={<ExpandIcon />}
            onClick={handleGroupManageClick}
            reverse={true}
            sx={{ cursor: "pointer", justifyContent: "space-between", padding: 0 }}
          >
            {t("群管理")}
          </IconButton>
        </MenuItem>
      )}

      {/* 消息免打扰、 消息置顶 */}
      <MessageOperationsGroup
        onDoNotDisturbChange={onDoNotDisturbChange}
        onStickToTopChange={onStickToTopChange}
        doNotDisturbed={groupDoNotDisturbed}
        doNotDisturbRunLoading={doNotDisturbRunLoading}
        stickToToped={groupStickToTop}
        stickToTopRunLoading={stickToTopRunLoading}
        currentConversation={currentConversation}
        onClearMessage={onClearMessage}
        isShowFilterUser={!group.closeSearchUser}
      />
      {/* 全员禁言(以下代码先不删，方便后续代码优化时删除无用数据) */}
      {/* {isAdminOrOwner && (
        <MenuItem>
          <Grid container justifyContent="space-between" alignItems="center">
            <Grid fontSize={14} color="common.foreground">
              {t("全员禁言")}
            </Grid>
            <Switch onChange={onGroupMuteChange} checked={group.groupMuted ?? false} disabled={muteGroupRunLoading} />
          </Grid>
        </MenuItem>
      )} */}

      {/* 二维码 */}
      {qrcodeAnchor &&
        (isPlatformMobile ? (
          <Modal
            placementX="CENTER"
            placementY="MIDDLE"
            maxWidth={240}
            stopPropagation={false}
            onClickAway={() => {
              setQrcodeAnchor(null)
            }}
          >
            <QrCodeView
              groupId={currentConversation?.targetId as string}
              groupQrCode={groupQrCode}
              groupQrCodeExpireTime={groupQrCodeExpireTime}
              setQrcodeAnchor={setQrcodeAnchor}
            />
          </Modal>
        ) : (
          <Dialog anchorX={qrcodeAnchor.anchorX} anchorY={qrcodeAnchor.anchorY} maxWidth={240}>
            <QrCodeView
              groupId={currentConversation?.targetId as string}
              groupQrCode={groupQrCode}
              groupQrCodeExpireTime={groupQrCodeExpireTime}
              setQrcodeAnchor={setQrcodeAnchor}
            />
          </Dialog>
        ))}
      {showQuitGroupConfirmationModal && (
        <ConfirmationModal title={t("退出群聊")} onConfirm={onGroupQuit} onCancel={closeQuitGroupConfirmationModal}>
          {t("退出群聊确认对话框标题")}
        </ConfirmationModal>
      )}
      {avatarCroppModel && (
        <AvatarCropping
          file={avatarCroppModel}
          onUpdateAvatar={onUpdateAvatar}
          onClose={handleCloseUpdateAvatarModal}
        />
      )}
    </>
  )
}
