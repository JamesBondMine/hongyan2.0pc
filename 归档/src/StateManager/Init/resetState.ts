import { messagesModule, groupModule, conversationModule, userModule } from "~/StateManager"

/**
 * 重置状态管理所有状态
 *
 */

export const resetState = () => {
  conversationModule.resetState()
  messagesModule.resetState()
  groupModule.resetState()
  userModule.resetState()
}
