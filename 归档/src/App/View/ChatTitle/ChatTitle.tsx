import React, { ReactNode, useEffect, useMemo, useRef, useState } from "react"
import { useSelector } from "react-redux"

import { LinkBox } from "~/App/View/ChatTitle/LinkBox"
import { EntityAvatar } from "~/components"
import { ReactComponent as BackIcon } from "~/components/assets/back.svg"
import { DEFAULT_FRIEND_ID, isDefaultFriend } from "~/constant"
import { Conversation, User } from "~/entities"
import { useGetGroupById, useGetSpecificConversation, useGetUserById, useGetUserDisplayName } from "~/hooks"
import { useCopyText } from "~/hooks/useCopyText"
import { CONVERSATION_TYPE } from "~/proto"
import { conversationModule, getCurUser, setCurrentConversationId } from "~/StateManager"
import { RootState } from "~/store"
import { Grid } from "~/system"
import { str2style } from "~/utils"
import { useCurrentRoleConfigById } from "~/websocket/hooks/useCurrentUserRoleConfig"

import { FriendsViewCard } from "../FriendsViewCard"

export type ChatTitleProps = {
  conversation: Conversation
  children: ReactNode
}

/**
 * 聊天标题组件。
 *
 * 这个组件显示了当前聊天的标题、头像和一些链接。
 *
 * @component
 * @example
 * 使用示例
 * <ChatTitle />
 */
export const ChatTitle: React.FC<ChatTitleProps> = React.memo(({ conversation, children }) => {
  const [showOfflineStatus, setShowOfflineStatus] = useState<number>(0)
  const specificConversation = useGetSpecificConversation(conversation)
  const getUserDisplayName = useGetUserDisplayName()
  const user = useGetUserById(conversation.targetId)
  const group = useGetGroupById(conversation.targetId)
  const [offlineDuration, setOfflineDuration] = useState("")
  const chatTitleRef = useRef("")
  const copyText = useCopyText()
  const { roleConfig: visibleUserIpOnPc } = useCurrentRoleConfigById("visibleUserIpOnPc")

  /**
   * 计算会话标题名称。
   *
   * @returns {string} 返回计算得出的会话标题名称，类型为字符串。s
   */
  const conversationTitleName = useMemo(() => {
    if (conversation.type === CONVERSATION_TYPE.GROUP && group?.name) {
      chatTitleRef.current = group.name

      return <span style={{ userSelect: "text" }}>{chatTitleRef.current}</span>
    }

    // 系统会话
    if (specificConversation && isDefaultFriend(conversation.targetId)) {
      chatTitleRef.current = specificConversation.remarks || specificConversation.name

      return <span style={{ userSelect: "text" }}>{chatTitleRef.current}</span>
    }

    if (conversation.type === CONVERSATION_TYPE.FRIEND && user) {
      chatTitleRef.current = getUserDisplayName(user)

      const userNameD = [
        <Grid key={"userName"} sx={{ display: "flex" }}>
          <Grid
            style={{
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            }}
          >
            <span style={{ userSelect: "text" }}>{chatTitleRef.current}</span>
          </Grid>
          {!user.onlineStatus && showOfflineStatus === 1 && (
            <Grid
              sx={{ color: "rgba(153, 153, 153, 1)", fontSize: "12px", lineHeight: "24px", cursor: "default" }}
              style={str2style(`flex-shrink: 0;padding: 0 5px;`)}
              // 防止点击触发复制会话title操作
              onClick={(e) => e.stopPropagation()}
            >
              {offlineDuration}
            </Grid>
          )}
        </Grid>,
      ]

      const { latestIp, latestArea, onlineStatus } = user
      // console.log("是否显示用ip地址", visibleUserIpOnPc, {
      //   latestIp,
      //   latestArea,
      //   onlineStatus,
      //   showOfflineStatus: user.showOfflineStatus,
      // })

      if (visibleUserIpOnPc?.configValue && latestIp) {
        const showLatestArea = [latestIp]

        if (latestArea) {
          showLatestArea.push(latestArea)
        }

        userNameD.push(
          <div
            key={"latestIp"}
            style={{
              color: "#666666",
              marginTop: 4,
              fontSize: "12px",
              lineHeight: "16px",
              cursor: "default",
            }}
          >
            [{showLatestArea.join("_")}]
          </div>,
        )
      }

      return userNameD
    }

    chatTitleRef.current = ""

    return <span style={{ userSelect: "text" }}>{chatTitleRef.current}</span>
  }, [
    group,
    user,
    user?.latestIp,
    conversation,
    specificConversation,
    showOfflineStatus,
    visibleUserIpOnPc,
    offlineDuration,
  ])

  /**
   * 获取实体（用户或群组）。
   *
   * @returns {object} 用户或群组实体
   */
  const entity = useMemo(() => {
    if (isDefaultFriend(conversation.targetId) && specificConversation) {
      return specificConversation as unknown as User
    }

    if (conversation.type === CONVERSATION_TYPE.GROUP) {
      return group as unknown as User
    }

    return user
  }, [conversation, specificConversation, group, user])

  const isSystemAnnouncement = useMemo(
    () =>
      specificConversation?.targetId === DEFAULT_FRIEND_ID.SYSTEM_ANOUNCEMENT ||
      specificConversation?.targetId === DEFAULT_FRIEND_ID.MASS_MAILING_ASSISTANT ||
      specificConversation?.targetId === DEFAULT_FRIEND_ID.PAYMENT_NOTICE,
    [specificConversation],
  )

  useEffect(() => {
    if (!user) return

    getCurUserType()
  }, [user?.id])

  async function getCurUserType() {
    const { showOfflineStatus } = await getCurUser(user?.id as string)

    if (showOfflineStatus) {
      setShowOfflineStatus(showOfflineStatus)
    }
  }

  // 返回会话列表
  function goBackConversationList() {
    window.globalNavigate(-1)

    conversationModule.dispatch(setCurrentConversationId(undefined))
  }

  const { isPlatformMobile } = useSelector((state: RootState) => state.app)

  const isGroupType = conversation?.type === CONVERSATION_TYPE.GROUP
  const isGroupBand = group?.status === "BANNED" && isGroupType

  return (
    <Grid flex={1} bgcolor="common.background">
      <div
        style={{
          display: "flex",
          alignItems: "center",
          flex: 1,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", padding: 10 }}>
          {isPlatformMobile && (
            <BackIcon
              style={{ width: 16, marginRight: 10, cursor: "pointer", zIndex: isGroupBand ? 102 : 0 }}
              // 要比封禁的zindex101大
              onClick={goBackConversationList}
            />
          )}
          <Grid>
            {conversation?.type === CONVERSATION_TYPE.FRIEND && !isDefaultFriend(conversation.targetId) && user ? (
              <FriendsViewCard user={{ ...entity, ...user }} showTitle={false} alignItems={"flex-start"} />
            ) : (
              <EntityAvatar entity={entity} />
            )}
          </Grid>
        </div>

        <div
          style={{
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
            userSelect: "text",
            cursor: "pointer",
          }}
          onClick={() => {
            if ((globalThis as any).getSelection().toString().length === 0) {
              copyText(chatTitleRef.current)
            }
          }}
        >
          {conversationTitleName}
        </div>
        <div style={{ display: "flex", flexShrink: 0, marginLeft: "auto", marginRight: 15 }}>{children}</div>
      </div>

      {/* 标签栏 */}
      {!isSystemAnnouncement && (
        <Grid p={10} pb={0} borderTop={1} borderColor="friendChatView.border">
          {/*链接,系统公告不需要链接*/}
          <Grid fontWeight={400} fontSize={12}>
            <LinkBox setOfflineDuration={setOfflineDuration} currentConversation={conversation} />
          </Grid>
        </Grid>
      )}
    </Grid>
  )
})
