import { pinyin } from "pinyin-pro"

import { DEFAULT_FRIEND_ID } from "~/constant"
import { User, UserDisableStatus } from "~/entities"

const cache: Record<string, string> = {}
/**
 * 返回首字母，汉语则返回拼音首字母，对于非字母的一律返回 "#"
 *
 * @param input 输入
 * @returns 输入的首字母或 "#"
 */
export const initialLetter = (input: string) => {
  if (cache[input]) return cache[input]

  const initial = (pinyin(input?.[0], { toneType: "none", pattern: "first", mode: "surname" }) || [])[0]

  if (initial && initial.match(/^[A-z]$/)) {
    cache[input] = initial

    return initial.toUpperCase()
  }

  cache[input] = "#"

  return "#"
}

const pinyinCache: Record<string, string> = {}

export const pinyinLetter = (name = "") => {
  if (pinyinCache[name]) {
    return pinyinCache[name]
  }

  if (/^[0-9]$/.test(name)) {
    // 纯数字，临时解决方案是前缀拼接10个z，保证在排序时排在后面
    pinyinCache[name] = `zzzzzzzzzz${name}`
  } else {
    // 中文、字母、数字混合的，为保证数字在后面，临时解决方案是数字前面拼接5个z
    const formatName = name.replace(/\d+/g, (match) => "zzzzz" + match)
    pinyinCache[name] =
      pinyin(formatName, { pattern: "first", toneType: "none", type: "array", mode: "surname" })?.join("") || formatName
  }

  return pinyinCache[name]
}

/**
 * 根据用户昵称进行排序
 *
 * @param 用户数组
 * @returns 返回排序结果
 */
export const sortUsersByNickname = (users?: User[]) => {
  if (!users) return []

  const sortUsers = users
    .filter(Boolean)
    .sort((l, r) => initialLetter(l.nickname).localeCompare(initialLetter(r.nickname)))

  return sortUsers
}

/**
 * 过滤文件助手和已注销用户
 *
 * @param 用户数组
 * @returns 返回过滤结果
 */
export const filterUsersNoFileAndDisable = (users?: User[]) => {
  if (!users) return []

  const fiterUsers = users.filter(
    (item) =>
      item.id !== DEFAULT_FRIEND_ID.FILE_ASSISTANT && item.disableStatus !== UserDisableStatus.ACCOUNT_CANCELLATIONS,
  )

  return fiterUsers
}
