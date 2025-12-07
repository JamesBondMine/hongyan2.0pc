import { useEffect, useMemo, useState } from "react"

import { FriendActionNodes } from "~/App/Popup/FriendActionNodes"
import { FriendBlacklist } from "~/App/Popup/FriendBlacklist"
import { UserDialog } from "~/components"
import { parseConversationId, User, UserDisableStatus } from "~/entities"
import { useGetUserById } from "~/hooks"
import { fetchUser, groupModule, updateMembers, useConversationModel, usePopupModel } from "~/StateManager"
import { EntityId } from "~/utils"

import { UserDialogRemarksDescription } from "./UserDialogRemarksDescription"

const userDialogSX = {
  zIndex: "300",
}

/**
 * 好友资料对话框
 *
 * @returns 好友资料对话框节点
 */
export const FriendProfileDialog: React.FC = () => {
  const friendProfileDialog = usePopupModel("friendProfileDialog")
  const friendOrUser = useGetUserById(friendProfileDialog?.id)
  const currentConversationId = useConversationModel("currentId")

  const [userInfo, setUserInfo] = useState<User>()
  const [dialogHeight, setDialogHeight] = useState(0)

  const friendInfo = useMemo(() => {
    return { ...userInfo, ...friendOrUser } as User
  }, [userInfo, friendOrUser])

  useEffect(() => {
    if (!friendProfileDialog || !friendProfileDialog.id) return

    //  每次打开时以好友姿态 去请求，更新数据，避免用户信息更新后，好友资料对话框还显示旧数据
    getCurrUserInfo(friendProfileDialog.id)
  }, [friendProfileDialog])

  useEffect(() => {
    if (!friendProfileDialog || !friendInfo?.nickname) return

    setDialogHeight(0)
    setTimeout(() => {
      const ele = document.getElementById("user_dialog")

      if (ele) {
        const rect = ele.getBoundingClientRect()

        if (rect.top < 0) {
          const height = rect.height + rect.top
          setDialogHeight(height)
        } else if (rect.top + rect.height > document.body.clientHeight) {
          const height = window.innerHeight - rect.top
          setDialogHeight(height)
        } else {
          setDialogHeight(rect.height)
        }
      }
    }, 100)
  }, [friendProfileDialog, friendInfo?.nickname])

  //  好友备注
  const userRemarksDescriptionNode = useMemo(() => {
    if (friendInfo) {
      const { id, disableStatus } = friendInfo

      if (friendInfo.status === 1 && disableStatus !== UserDisableStatus.ACCOUNT_CANCELLATIONS) {
        return <UserDialogRemarksDescription user={friendInfo} />
      }
    }

    return null
  }, [friendInfo])

  // 黑名单
  const blacklist = useMemo(() => {
    if (friendInfo) {
      const { id, disableStatus } = friendInfo

      if (friendInfo.status === 1 && disableStatus !== UserDisableStatus.ACCOUNT_CANCELLATIONS) {
        return <FriendBlacklist friendOrUser={friendInfo} />
      }
    }

    return null
  }, [friendInfo])

  // 针对好友的操作
  const actionNode = useMemo(() => {
    if (friendInfo && friendProfileDialog) {
      return (
        <FriendActionNodes
          friendOrUser={friendInfo}
          hideDelete={friendProfileDialog.hideDelete}
          targetId={friendProfileDialog.id}
          isFriend={friendInfo.status === 1}
        />
      )
    }

    return null
  }, [friendInfo, friendProfileDialog])

  if (!friendProfileDialog) {
    return null
  }

  const { anchorX, anchorY, offsetX, offsetY } = friendProfileDialog

  if (!friendInfo?.nickname) {
    return null
  }

  async function getCurrUserInfo(userId: EntityId) {
    try {
      const res = await fetchUser(userId, true)

      if (res && res.nickname) {
        setUserInfo(res)

        // 主动更新群成员信息
        if (currentConversationId) {
          const [conversationType, targetId] = parseConversationId(currentConversationId)
          // 更新状态数据
          groupModule.dispatch(
            updateMembers(targetId, {
              memberIds: [res.id],
              properties: { avatar: res.avatar },
            }),
          )
        }
      }
    } catch (e) {
      console.log(e)
    }
  }

  // FIXME: ConfirmationModal 需要放在 Popup 层不然 z-index 会失效
  return (
    <>
      <UserDialog
        id="user_dialog"
        key={friendInfo.id}
        anchorX={anchorX}
        anchorY={anchorY}
        offsetX={offsetX}
        offsetY={offsetY}
        user={friendInfo}
        cardAddonNode={blacklist}
        actionNode={actionNode}
        sx={{ ...userDialogSX, height: dialogHeight || "auto", overflow: "auto" }}
      >
        {userRemarksDescriptionNode}
      </UserDialog>
    </>
  )
}
