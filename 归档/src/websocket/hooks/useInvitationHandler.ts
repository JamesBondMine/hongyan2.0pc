import { updateInvitationsUnRead } from "~/services/java/invitations"
import { updateInvitationsUpdateTime } from "~/StateManager"
import { upsertOneInvitation } from "~/utils"

/**
 * 返回邀请 handler
 *
 * @returns 邀请 handler
 */
export const useInvitationHandler = () => {
  // 处理邀请事件
  const handleInvitationEvent = async ({ hashKey }: any) => {
    // 更新本地数据
    await upsertOneInvitation({ hashKey, beStatus: 0, isRead: 0, isDel: 0 })
    // 触发数据变更
    updateInvitationsUpdateTime(String(Date.now()))
    // 重新计算未读数
    updateInvitationsUnRead()
  }

  return {
    handleInvitationAccepted: handleInvitationEvent,
    handleInvitationReceived: handleInvitationEvent,
  }
}
