/**
 * 默认消息位置索引
 */
export const DEFAULT_MESSAGE_POSITION_INDEX = -1

/**
 * 默认消息列表 pagesize
 */
export const DEFAULT_MESSAGE_PAGE_SIZE = 50

/**
 * 图片消息宽高边界
 */
export const IMAGE_MESSAGE_LIMIT = {
  HEIGHT: {
    MIN: 40,
    MAX: 200,
  },
  WIDTH: {
    MIN: 40,
    MAX: 400,
  },
  SRICKERS_HEIGHT: {
    MIN: 102,
    MAX: 102,
  },
  SRICKERS_WIDTH: {
    MIN: 102,
    MAX: 102,
  },
}

export const AT_MESSAGE_SYMBOL = "@"

export const GROUP_SENDING_LATEST_MESSAGE = "GROUP_SENDING_LATEST_MESSAGE"

export const CHAT_VIEW_TEXTAREA_DOM_ID = "chat-view-text-area"

// 群公告模拟消息id
export const GROUP_NOTICE_MESSAGE_ID = "-1"
// 默认消息tab id
export const MESSAGE_TAB_ID = "0"

// 开启/关闭群通知，不显示消息类型
// export const GROUP_NOTICE_NOSHOW_MESSAGE_TYPE = [
//   "GROUP_CHAT_ERROR",
//   "GROUP_DELETE_ANNOUNCEMENT",
//   "GROUP_DISSOLVE",
//   "GROUP_EDIT_AVATAR",
//   "GROUP_EDIT_ANNOUNCEMENT",
//   "GROUP_EDIT_NAME",
//   "GROUP_EDIT_OPERATORS",
//   "GROUP_INVITATION",
//   "GROUP_INVITE",
//   "GROUP_INVITE_BLACK_ERROR",
//   "GROUP_INVITE_ERROR",
//   "GROUP_IS_SHOW_HISTORY_MESSAGE",
//   "GROUP_JOIN",
//   "GROUP_LEAVE",
//   "GROUP_MESSAGE_CLEAR_TIME",
//   "GROUP_MUTE",
//   "GROUP_MUTE_MEMBER",
//   "GROUP_REMOVE_MEMBER",
//   "GROUP_TRANSFER_OWNER",
// ]
