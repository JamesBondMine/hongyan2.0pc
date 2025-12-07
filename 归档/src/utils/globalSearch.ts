import { DEFAULT_FRIEND_ID } from "~/constant"
import { Group, GroupMember, Message, User } from "~/entities"
import { CONVERSATION_TYPE } from "~/proto"
import { matchString, MessageType } from "~/utils"

/**
 * 根据关键词搜索好友列表
 * @param keyword - 搜索关键词
 * @param friends - 好友列表
 * @returns 匹配到的好友列表
 */
export const searchFriends = (keyword: string, friends: User[], isShowFileAssistant = true): User[] => {
  return friends.filter((friend) => {
    if (!isShowFileAssistant && friend.id === DEFAULT_FRIEND_ID.FILE_ASSISTANT) return false

    return (
      matchString(friend.nickname, keyword) ||
      matchString(friend.nicknamePinyin, keyword) ||
      matchString(friend.remarks, keyword) ||
      matchString(friend.remarksPinyin, keyword) ||
      matchString(friend.username, keyword)
    )
  })
}

/**
 * 根据关键词搜索群组
 * @param keyword - 搜索关键词
 * @param groups - 群组列表
 * @returns 匹配到的群组列表
 */
export const searchGroups = (keyword: string, groups: Group[]): Group[] => {
  return groups.filter((group) => matchString(group.name, keyword))
}

/**
 * 根据关键词搜索文本消息
 * @param keyword - 搜索关键词
 * @param allMessage - 所有消息列表
 * @param groups - 群组列表
 * @param friends - 好友列表
 * @returns 匹配到的文本消息列表
 */
export const searchTextMessages = (keyword: string, allMessage: Message[], groups: Group[], friends: User[]) => {
  const textMessages = allMessage.filter((message) => message.type === MessageType.TEXT)

  return textMessages
    .filter((message) => message.type === MessageType.TEXT && matchString(message.body.content, keyword))
    .map((message) => {
      const targetId = message.conversationId.toString().match(/\d+/)?.[0] ?? ""

      const target =
        message.conversationType === CONVERSATION_TYPE.FRIEND
          ? friends.find(({ id }: User) => id === targetId ?? "")
          : groups.find(({ id }: Group) => id === targetId ?? "")

      return {
        targetInfo: target || {},
        message: message,
      }
    })
}

/**
 * 根据关键字搜索群成员。
 * @function
 * @param {string} keyword - 搜索的关键字。
 * @param {GroupMember[]} members - 要搜索的成员数组。
 *
 * @returns {GroupMember[]} - 返回匹配关键字的成员数组。
 */
export const searchGroupMembers = (keyword: string, members: GroupMember[]): GroupMember[] => {
  return members.filter(
    (member) =>
      matchString(member.title, keyword) ||
      matchString(member.nickname, keyword) ||
      matchString(member.username, keyword) ||
      matchString(member.remarks, keyword),
  )
}

// 格式化消息搜索结果
export const formatSearchMessages = (messages: Message[], groups: Group[], friends: User[]) => {
  return messages.map((message) => {
    const targetId = message.targetId
    const target =
      message.conversationType === CONVERSATION_TYPE.FRIEND
        ? friends.find(({ id }: User) => id === targetId)
        : groups.find(({ id }: Group) => id === targetId)

    return {
      targetInfo: target || {},
      message: message,
    }
  })
}
