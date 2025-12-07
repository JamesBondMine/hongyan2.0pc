import { TranslationKey } from "~/i18n"

import { RECORDS as SMS_COUNTRY } from "./SMS_COUNTRY.json"
export type TInternationalAreaCode = {
  id: number
  enName: string
  country: TranslationKey
  prefix: number | string
  price: number
  pinYinIndex: string
  logo: string
  esName: string
}

/**
 * 根据拼音索引和国家名称对区号进行排序的函数。
 */
const sortAreaCodes = (a: TInternationalAreaCode, b: TInternationalAreaCode) => {
  // 首先按照拼音索引排序
  const result = a.pinYinIndex.localeCompare(b.pinYinIndex, "zh-Hans-CN", { sensitivity: "accent" })

  if (result !== 0) {
    return result
  }

  // 如果拼音索引相同，再按照国家名称排序
  return a.country.localeCompare(b.country, "zh-Hans-CN", { sensitivity: "accent" })
}

/**
 * 根据拼音索引的首字母对区号进行分组。
 * @param {TInternationalAreaCode[]} areaCodes - 待分组的区号数组
 *  @returns {Object} - 返回排序后的区号数组 sortedAreaCodes 和分组后的区号数组 groups
 */
export const groupAreaCodes = (areaCodes: TInternationalAreaCode[]) => {
  // 根据拼音索引进行排序
  const sortedAreaCodes = areaCodes
    .sort((a, b) => a.pinYinIndex.localeCompare(b.pinYinIndex, "zh-Hans-CN", { sensitivity: "accent" }))
    .map((item) => {
      return { ...item, prefix: `+${item.prefix}` }
    })

  // 提取拼音索引的首字母并去重
  const groups = [
    ...new Set(
      sortedAreaCodes.map((item) => {
        const firstLetter = item.pinYinIndex[0].toUpperCase()

        return firstLetter
      }),
    ),
  ]

  const groupedAreaCodes: { [key: string]: TInternationalAreaCode[] } = areaCodes.reduce<{
    [key: string]: TInternationalAreaCode[]
  }>((acc, internationalAreaCode) => {
    const firstLetter = internationalAreaCode.pinYinIndex[0].toUpperCase()

    if (!acc[firstLetter]) {
      acc[firstLetter] = []
    }

    acc[firstLetter].push(internationalAreaCode)

    return acc
  }, {})

  const groupCounts = Object.values(groupedAreaCodes).map((item) => item.length)

  return { sortedAreaCodes, groupCounts, groups }
}

// 对区号进行排序和分组
export const sortedAndGroupedAreaCodes = groupAreaCodes(SMS_COUNTRY as TInternationalAreaCode[])

/**
 * 检查传入的区域代码是否存在于已排序并分组的区域代码列表中。
 * @param areaCode - 待检查的区域代码
 * @returns 如果传入的区域代码存在于列表中，则返回true，否则返回false
 */
export const checkAreaCodeExist = (areaCode: string): boolean => {
  const { sortedAreaCodes } = sortedAndGroupedAreaCodes

  return sortedAreaCodes.some((code) => code.prefix === areaCode)
}
