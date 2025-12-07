/**
 * 事件对象
 * @typedef {object} EventObject
 * @property {string} updateHttp - HTTP更新事件
 */
export const customEvents = {
  UPDATE_HTTP: "updateHttp",
  MESSAGE_HISTORY: "messageHistory",
  SCROLL_TO_BOTTOM: "scrollToBottom", // 滚动到消息列表底部
  CLEAR_MESSAGE_LIST: "clearMessageList", // 清空消息列表
  SIGN_OUT: "signOut", // 退出登陆
  CLOSE_WEBSOCKET: "closeWebSocket", // 关闭 WebSocket 连接
  DELETE_CONVERSATION_ITEM: "deleteConversationItem",
}

/**
 * 分发事件
 * @param {string} evnetName - 事件名称
 * @returns {void}
 */
export const customDispatchEvent = (evnetName: string) => {
  return window.dispatchEvent(new Event(evnetName))
}

/**
 * 分发事件带参数
 * @param {string} evnetName - 事件名称
 * @param {any} eventDetail - 事件参数
 * @returns {void}
 */
export const customDispatchEventWithParams = (evnetName: string, eventDetail: any) => {
  return window.dispatchEvent(
    new CustomEvent(evnetName, {
      detail: eventDetail,
    }),
  )
}
