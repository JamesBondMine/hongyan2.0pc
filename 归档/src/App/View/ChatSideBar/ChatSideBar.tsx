import { EntityId } from "@reduxjs/toolkit"
import { useRequest, useToggle, useUnmountedRef } from "ahooks"
import { debounce } from "lodash"
import React, { useCallback, useEffect, useRef, useState } from "react"
import { useTranslation } from "react-i18next"

import { FriendChatSideBar } from "~/App/View/ChatSideBar/FriendChatSideBar"
import { ConfirmationModal, SideBarProps } from "~/components"
import { MobileActionTitle } from "~/components/MobileActionTitle"
import SideModal from "~/components/SideModal"
import { REFRESH_ONLINE_MEMBERS } from "~/constant"
import { Conversation, Group } from "~/entities"
import {
  useDisbandGroup,
  useDoNotDisturb,
  useFetchGroup,
  useFlashToast,
  useGetGroupById,
  useGetUserById,
  useStickToTop,
  useStopPropagation,
  useUnsetFriendProfileDialog,
} from "~/hooks"
import { CONVERSATION_TYPE } from "~/proto"
import { groups } from "~/services"
import { fetchAllGroupOnlineMembers } from "~/services/java/groups"
import { groupModule, popupModule, setClearMessageModal, updateGroup } from "~/StateManager"
import { useAppSelector } from "~/store"
import { Box } from "~/system"
import { isShowErrorMessage } from "~/utils/service"
import { useCurrentRoleConfigById } from "~/websocket/hooks/useCurrentUserRoleConfig"

import { GroupMembersSideBar } from "../GroupMembersSideBar"
import { GroupRobotMembersSideBar } from "../GroupRobotMembersSideBar"

import { DangerouslyCancelButton } from "./DangerouslyCancelButton"
import { GroupChatSideBar } from "./GroupChatSideBar"
import GroupManage from "./GroupManage"
import { SideBarFooter } from "./SideBarFooter"

/**
 * 聊天侧边栏属性，可传入除 children 外侧边栏的属性
 */
export type ChatSideBarProps = {
  currentConversation: Conversation
  groupId?: EntityId
  closeChatSideBar: () => void
  // groupMembers?: {
  //   currentUserMember?: GroupMember
  //   members: GroupMember[]
  // }
} & Omit<SideBarProps, "children">

/**
 * 聊天侧边栏
 *
 * @param props 聊天侧边栏属性s
 * @returns 聊天侧边栏节点
 */
export const ChatSideBar: React.FC<ChatSideBarProps> = ({
  closeChatSideBar,
  groupId,
  currentConversation,
  // groupMembers,
}) => {
  const { t } = useTranslation()
  const [showGroupMembers, setShowGroupMembers] = useState(false)
  const [showGroupRobotMembers, setShowGroupRobotMembers] = useState(false)
  const [showGroupManagePanel, { setLeft: onCloseGroupManagePanel, setRight: onShowGroupManagePanel }] =
    useToggle(false)
  const sideBarRef = useRef<HTMLDivElement>(null)
  const friend = useGetUserById(currentConversation?.targetId)
  const group = useGetGroupById(currentConversation?.targetId)

  const flashToast = useFlashToast()
  // 更新群组信息
  const fetchGroup = useFetchGroup()

  const [groupStickToTop, { set: setGroupStickToTop }] = useToggle(false)
  const [friendStickToTop, { set: setFriendStickToTop }] = useToggle(false)
  const [friendDoNotDisturbed, { set: setFriendDoNotDisturbed }] = useToggle(false)
  const [groupDoNotDisturbed, { set: setGroupDoNotDisturbed }] = useToggle(false)
  const [showDissolveGroupModal, { setLeft: closeDissolveModal, setRight: openDissolveModal }] = useToggle(false)

  const handleOpenDissolveModal = useStopPropagation(openDissolveModal)
  const unsetFriendProfileDialog = useUnsetFriendProfileDialog()
  // 消息免打扰
  const doNotDisturb = useDoNotDisturb(currentConversation)
  const { loading: doNotDisturbRunLoading, run: doNotDisturbRun } = useRequest(doNotDisturb, {
    manual: true,
    onError: () => {
      setFriendDoNotDisturbed(!friendDoNotDisturbed)
      setGroupDoNotDisturbed(!groupDoNotDisturbed)
    },
  })

  const onDoNotDisturbChange = useCallback(
    debounce((event: React.ChangeEvent<HTMLInputElement>) => {
      // 处理点击事件的逻辑
      const newValue = !event.target.checked
      setFriendDoNotDisturbed(newValue)
      setGroupDoNotDisturbed(newValue)
      doNotDisturbRun(newValue)
    }, 500),
    [doNotDisturbRun, setFriendDoNotDisturbed, setGroupDoNotDisturbed],
  )

  // 消息置顶
  const stickToTop = useStickToTop(currentConversation)

  useEffect(() => {
    setGroupStickToTop(group?.stickToToped ?? false)
  }, [group?.stickToToped])

  useEffect(() => {
    setFriendStickToTop(Boolean(currentConversation?.pinnedTime) ?? false)
  }, [currentConversation?.pinnedTime])

  useEffect(() => {
    setFriendDoNotDisturbed(friend?.doNotDisturbed ?? false)
  }, [friend?.doNotDisturbed])

  useEffect(() => {
    setGroupDoNotDisturbed(group?.doNotDisturbed ?? false)
  }, [group?.doNotDisturbed])

  const { loading: stickToTopRunLoading, run: stickToTopRun } = useRequest(stickToTop, {
    manual: true,
    onError: () => {
      setGroupStickToTop(!groupStickToTop)
      setFriendStickToTop(!groupStickToTop)
    },
  })
  const onStickToTopChange = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      const newValue = event.target.checked
      setGroupStickToTop(newValue)
      setFriendStickToTop(newValue)
      stickToTopRun(newValue)
    },
    [stickToTopRun],
  )

  const onClearMessage = useCallback(() => {
    // 操作人 ， 群聊ID/好友ID， clearAllUserMsg=true chatType会话类型

    popupModule.dispatch(setClearMessageModal(true))
  }, [])
  // 全员禁言
  const { loading: muteGroupRunLoading, run: muteGroupRun } = useRequest(groups.groupForbidSendMsg, {
    manual: true,
    onSuccess: (groupMuted) => {
      group && groupModule.dispatch(updateGroup(group?.id, { groupMuted: groupMuted }))
      fetchGroup(group?.id)
    },
    onError: (error: any) => {
      if (isShowErrorMessage(error)) {
        flashToast(error.message)
      }
    },
  })

  const onGroupMuteChange = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      if (!group) {
        return
      }

      muteGroupRun(group.id, event.target.checked)
    },
    [group, muteGroupRun],
  )

  const disbandGroup = useDisbandGroup(group as Group)
  const onGroupMemberListClick = () => setShowGroupMembers(true)
  const onGroupRobotMemberListClick = () => setShowGroupRobotMembers(true)

  const groupChatSideBarProps = {
    onGroupRobotMemberListClick,
    onGroupMemberListClick,
    onDoNotDisturbChange,
    sideBarRef,
    onStickToTopChange,
    onGroupMuteChange,
    muteGroupRunLoading,
    groupDoNotDisturbed,
    groupStickToTop,
    stickToTopRunLoading,
    doNotDisturbRunLoading,
    onClearMessage,
    currentConversation,
    onShowGroupManagePanel,
    // groupMembers,
  }

  const friendChatSideBarProps = {
    onDoNotDisturbChange,
    onStickToTopChange,
    stickToTopRunLoading,
    doNotDisturbRunLoading,
    friendDoNotDisturbed,
    friendStickToTop,
    currentConversation,
    onClearMessage,
  }
  const onDisbandGroupConfirm = async () => {
    await disbandGroup()
    closeDissolveModal()
  }
  const { isPlatformMobile } = useAppSelector((state) => state.app)

  /* ---------- 群成员列表把在线群成员展示在前相关 ---------- */
  // 组件卸载 ref
  const unmountedRef = useUnmountedRef()
  const onlineMembersTimerId = useRef<number>()
  // 用户配置信息
  const { roleConfig: allowOnlineGuIds } = useCurrentRoleConfigById("allowOnlineGuIds")
  // 在线群成员 ID
  const [groupOnlineMemberIds, setGroupOnlineMemberIds] = useState<string[]>([])

  // 渲染聊天框的右边栏
  const renSideBar = () => {
    // 群成员列表展示
    if (showGroupMembers && groupId) {
      return (
        <GroupMembersSideBar
          currentConversation={currentConversation}
          groupId={groupId}
          groupOnlineMemberIds={groupOnlineMemberIds}
          onBackClick={() => setShowGroupMembers(false)}
        />
      )
    }

    if (showGroupRobotMembers && groupId) {
      return <GroupRobotMembersSideBar onBackClick={() => setShowGroupRobotMembers(false)} groupId={groupId} />
    }

    if (showGroupManagePanel) {
      return <GroupManage onBackClick={onCloseGroupManagePanel} {...groupChatSideBarProps} group={group as Group} />
    }

    if (currentConversation.type === CONVERSATION_TYPE.FRIEND && friend) {
      return <FriendChatSideBar {...friendChatSideBarProps} />
    }

    if (currentConversation.type === CONVERSATION_TYPE.GROUP && group) {
      return <GroupChatSideBar {...groupChatSideBarProps} group={group as Group} />
    }
  }

  const renTitle = () => {
    // 群成员列表展示
    if (showGroupMembers && groupId) {
      return (
        <MobileActionTitle
          title={
            <Box display="flex" flexDirection="column">
              <Box>{t("群成员")}</Box>
              {allowOnlineGuIds?.configValue && (
                <Box mt={4} fontSize={11} color="common.subForeground">
                  {t("群成员在线人数", { count: groupOnlineMemberIds.length })}
                </Box>
              )}
            </Box>
          }
          onBack={(e) => {
            e?.stopPropagation()
            unsetFriendProfileDialog()
            setShowGroupMembers(false)
          }}
          isShowBack
        />
      )
    }

    if (showGroupRobotMembers && groupId) {
      return (
        <MobileActionTitle
          title={t("群机器人")}
          onBack={(e) => {
            e?.stopPropagation()
            unsetFriendProfileDialog()
            setShowGroupRobotMembers(false)
          }}
          isShowBack={true}
        />
      )
    }

    if (showGroupManagePanel) {
      return (
        <MobileActionTitle
          title={t("群管理")}
          onBack={(e) => {
            e?.stopPropagation()
            onCloseGroupManagePanel()
          }}
          isShowBack={true}
        />
      )
    }

    return isPlatformMobile ? (
      <MobileActionTitle title={t("设置")} onBack={closeChatSideBar} isShowBack />
    ) : (
      <Box height={10} />
    )
  }

  const renFooter = () => {
    // 查看群成员、群机器人时不展示底部按钮
    if (showGroupMembers || showGroupRobotMembers) {
      return null
    }

    if (showGroupManagePanel && group?.currentUserRole === "OWNER") {
      return (
        <DangerouslyCancelButton sx={{ fontSize: 14 }} onClick={handleOpenDissolveModal}>
          <Box>{t("解散群组")}</Box>
        </DangerouslyCancelButton>
      )
    }

    return (
      <SideBarFooter
        conversation={currentConversation}
        friend={friend}
        group={group as Group}
        onGroupMemberListClick={onGroupMemberListClick}
      />
    )
  }

  // 在线状态更新时，更新群成员信息
  useEffect(() => {
    if (!showGroupMembers || !groupId || !allowOnlineGuIds?.configValue) {
      clearRefreshOnlineMembersTimer()

      return
    }

    // 更新群成员在线状态
    refreshOnlineMembers()
  }, [showGroupMembers, groupId, allowOnlineGuIds?.configValue])

  // 清除所有在线群成员信息轮询定时器
  function clearRefreshOnlineMembersTimer() {
    if (onlineMembersTimerId.current) {
      clearTimeout(onlineMembersTimerId.current)
      onlineMembersTimerId.current = undefined
    }
  }

  // 轮询获取所有在线群成员信息
  async function refreshOnlineMembers() {
    clearRefreshOnlineMembersTimer()

    // 检查组件是否已卸载
    if (unmountedRef.current || !groupId) return

    // 获取所有在线状态
    const fetchRes = await fetchAllGroupOnlineMembers(String(groupId))

    if (fetchRes) {
      // 获取所有在线群成员 ID
      setGroupOnlineMemberIds(fetchRes)
    }

    // 每 30s 更新一次群成员在线信息
    onlineMembersTimerId.current = window.setTimeout(() => {
      refreshOnlineMembers()
    }, REFRESH_ONLINE_MEMBERS)
  }

  if (!currentConversation) {
    return null
  }

  return (
    <>
      <SideModal ref={sideBarRef} header={renTitle()} footer={renFooter()} onClose={closeChatSideBar}>
        <Box height="100%" style={{ padding: "0 10px", boxSizing: "border-box" }}>
          {renSideBar()}
        </Box>
      </SideModal>
      {showDissolveGroupModal && (
        <ConfirmationModal title={t("解散群组")} onConfirm={onDisbandGroupConfirm} onCancel={closeDissolveModal}>
          {t("解散群聊，并清空群内聊天记录")}
        </ConfirmationModal>
      )}
    </>
  )
}
