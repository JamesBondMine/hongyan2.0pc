import { pinyin } from "pinyin-pro"

import { SPECIFIC_SYMBOL, DEFAULT_FRIEND_ID } from "~/constant"
import { UserDisableStatus, type User, type UserSpecial } from "~/entities"

import { initialLetter } from "./pinyin"

function capitalizeFirstLetter(str: string) {
  return str.charAt(0).toUpperCase() + str.slice(1)
}

/**
 *
 * @param origin 需要排序的数组
 * @returns nickname作为key的map
 */
export const generateSortedPinyinMap = (origin: User[]) => {
  const resultMap = new Map<string, User[]>()

  origin
    .map<
      User & {
        firstLetter: string
      }
    >((item) => {
      return {
        ...item,
        firstLetter: initialLetter(item.nickname),
      }
    })
    .sort((left, right) => left.firstLetter.localeCompare(right.firstLetter))
    .forEach((item) => {
      resultMap.set(item.firstLetter, [...(resultMap.get(item.firstLetter) || []), item])
    })

  const noInitialLetterResult = resultMap.get(SPECIFIC_SYMBOL)

  if (noInitialLetterResult) {
    resultMap.delete(SPECIFIC_SYMBOL)
    resultMap.set(SPECIFIC_SYMBOL, noInitialLetterResult || [])
  }

  return resultMap
}

// export const generateSortedPinyinEntries = (
//   origin: User[],
// ): { groupsCount: number[]; groups: string[]; users: User[] } => {
//   const { special, normal } = origin.reduce(
//     (acc, item) => {
//       const firstLetter = capitalizeFirstLetter(initialLetter(item.remarks || item.nickname))

//       if (firstLetter === SPECIFIC_SYMBOL || item.disableStatus === UserDisableStatus.ACCOUNT_CANCELLATIONS) {
//         acc.special.push({ ...item, initialLetter: firstLetter })
//       } else {
//         acc.normal.push({ ...item, initialLetter: firstLetter })
//       }

//       return acc
//     },
//     { special: [] as UserSpecial[], normal: [] as UserSpecial[] },
//   )
//   const users = [...normal, ...special]
//     .filter((item) => item.id !== DEFAULT_FRIEND_ID.FILE_ASSISTANT)
//     .sort((a, b) => a.initialLetter.localeCompare(b.initialLetter, "zh"))
//     .sort((l, r) => {
//       if (l.initialLetter === "#" && r.initialLetter !== "#") {
//         return 1
//       } else if (l.initialLetter !== "#" && r.initialLetter === "#") {
//         return -1
//       } else {
//         return 0
//       }
//     })
//   const initialLetters = Object.entries(
//     users.reduce((acc, item) => {
//       const firstLetter = item.initialLetter
//       acc[firstLetter] = (acc[firstLetter] || 0) + 1

//       return acc
//     }, {} as Record<string, number>),
//   ).sort(([l], [r]) => {
//     return l.localeCompare(r)
//   })

//   // 将#分组排到最后
//   if (special.length) {
//     initialLetters.push(initialLetters.splice(0, 1)[0])
//   }

//   return {
//     groupsCount: initialLetters.map((item) => item[1]),
//     groups: initialLetters.map((item) => item[0]),
//     users,
//   }
// }

const isLetter = (char: string) => {
  return /^[A-Za-z]$/.test(char)
}
const isNumber = (char: string) => {
  return /^[0-9]$/.test(char)
}

// 输入一个字符串，给出这个字符串的首字母，要求：汉字转拼音取首字母并转为大写
// 字母转大写，其他一律转为'#'
const onTransformLetter = (str: string) => {
  // 输出首字母，不带音调，优先输出姓氏拼音
  const firstLetter = pinyin(str?.[0], { pattern: "first", toneType: "none", mode: "surname" })

  if (firstLetter && firstLetter.match(/^[A-z]$/)) {
    return firstLetter.toUpperCase()
  }

  return "#"
}
// 对传过来的数组进行排序
export const orderUsersFun = (arrs: User[]) => {
  // 先把汉字转化为拼音字母
  const letterArr = arrs.map((x) => ({
    ...x,
    SORT:
      pinyin((x.remarks || x.nickname) + x.username, { pattern: "first", toneType: "none", mode: "surname" }) ||
      "zzzzzz",
  }))
  // 删除字符串的空格
  const arr1 = letterArr.map((x) => ({ ...x, SORT: x.SORT.replace(/\s*/g, "").split("") }))

  return arr1.sort((a, b) => {
    if (a.SORT.join().startsWith(b.SORT.join())) return -1

    if (b.SORT.join().startsWith(a.SORT.join())) return 1

    const min = Math.min(a.SORT.length, b.SORT.length)
    for (let i = 0; i < min; i++) {
      const a1 = a.SORT[i]
      const b1 = b.SORT[i]
      // 需要判断是否为字母，字符，表情或者数字
      // 根据需求字母》数字》符号/表情，只需要判断前两者即可，其优先级的level分别为3/2/1
      // 首先判断出来a1，b1的type
      const aType = (isLetter(a1) && 3) || (isNumber(a1) && 2) || 1
      const bType = (isLetter(b1) && 3) || (isNumber(b1) && 2) || 1

      if (aType !== bType) return bType - aType

      // 判断a1和b1是否不等，不相等的话只判断字母或者数字的值。
      if (aType === bType && aType !== 1 && a1 !== b1) {
        if (aType === 3) {
          const upperA1 = a1.toUpperCase()
          const upperB1 = b1.toUpperCase()

          if (upperA1 !== upperB1) return upperA1.localeCompare(upperB1)
        }

        if (aType === 2) return +a1 - +b1
      }
    }

    return 0
  })
}

// 对传过来的users进行分组
export const groupUsersFun = (arrs: User[]) => {
  const obj: Record<string, { count: number; noSortUsers: User[] }> = {}
  const groups: string[] = []
  const groupsCount: number[] = []
  const sortUsers: User[] = []
  const arrs1 = arrs
    .filter((item) => item.id !== DEFAULT_FRIEND_ID.FILE_ASSISTANT)
    .map((x) => ({ ...x, initialLetter: x.disableStatus === 4 ? "#" : onTransformLetter(x.remarks || x.nickname) }))
  arrs1.forEach((x) => {
    if (obj[x.initialLetter]) {
      obj[x.initialLetter].count = obj[x.initialLetter].count + 1
      obj[x.initialLetter].noSortUsers.push(x)
    } else {
      obj[x.initialLetter] = { count: 1, noSortUsers: [x] }
    }
  })
  const keys = Object.keys(obj)
  const sortKeys = keys.includes("#")
    ? keys
        .filter((x) => x !== "#")
        .sort()
        .concat("#")
    : keys.sort()
  sortKeys.forEach((x) => {
    const { count, noSortUsers } = obj[x]
    groups.push(x)
    groupsCount.push(count)

    // 把已经注销的用户排到最后
    if (x === "#") {
      // 注销的用户
      const cancelledUsers: User[] = []
      // 没有注销的用户
      const normalUsers: User[] = []
      noSortUsers.forEach((x) => {
        if (x.disableStatus === 4) {
          cancelledUsers.push(x)

          return
        }

        normalUsers.push(x)
      })
      sortUsers.push(...orderUsersFun(normalUsers), ...orderUsersFun(cancelledUsers))
    } else {
      sortUsers.push(...orderUsersFun(noSortUsers))
    }
  })

  return { groups, groupsCount, users: sortUsers }
}
