import Storage from "store"

import { escapeRegExp } from "~/utils/messages"
import { SENSITIVE_LIST } from "~/utils/sensitive"

export const generateDesensitizedContent = (content = "") => {
  // 敏感词库
  const sensitiveList: string[] = Storage.get(SENSITIVE_LIST) || []

  sensitiveList.sort((a, b) => b.length - a.length)
  // 遍历敏感词库，替换为*
  sensitiveList.forEach((sensitive) => {
    const formateSensitive = escapeRegExp(sensitive)
    const reg = new RegExp(formateSensitive, "gi")
    content = content.replaceAll(reg, "*".repeat(sensitive.length))
  })

  return content
}
