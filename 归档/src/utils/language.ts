import { LANG, LanguageKey } from "~/i18n"

import { getSystemConfigLanguage } from "./getSystemConfig"

// 如果匹配不到语言则使用的默认语言，默认使用英语
const defaultLanguageKey: LanguageKey = "enUS"

let systemLangStr = ""

export function getSystemLanguageMatchSync(langStr = "") {
  if (langStr == "system" || !langStr) {
    return systemLangStr
  }

  return langStr
}

// 根据系统语言获取当前支持的语言
export async function getSystemLanguageMatch() {
  if (systemLangStr) {
    return systemLangStr
  }

  const sysLangStr = await getSystemLangStr()
  // console.log("获取系统语言标识：", sysLangStr);
  const sysLangArr = sysLangStr.toUpperCase().split("-")
  const sysLangKey: string = sysLangArr.join("").toUpperCase()

  // 项目中支持字体的字典查询对象
  const supportLangSliceDict: Record<LanguageKey, string[]> = {}
  const supportLangDict: Record<LanguageKey, string> = LANG

  let selectedLang: LanguageKey = ""

  let filterList: LanguageKey[] = []
  for (const key in supportLangDict) {
    const langStr = supportLangDict[key]
    supportLangSliceDict[key] = langStr.toUpperCase().split("-")
    filterList.push(key)

    if (key.toUpperCase() == sysLangKey) {
      selectedLang = key
    }
  }

  if (!selectedLang) {
    for (let i = 0; i < sysLangArr.length; i++) {
      const filterListNew: LanguageKey[] = []
      for (const index in filterList) {
        const key = filterList[index]

        if (supportLangSliceDict[key][i] == sysLangArr[i]) {
          filterListNew.push(key)
        }
      }

      if (filterListNew.length == 0) {
        if (i == 0) {
          // 一个都没匹配上则使用英文
          selectedLang = defaultLanguageKey
        } else {
          selectedLang = filterList[0]
        }

        break
      } else if (filterListNew.length == 1) {
        selectedLang = filterListNew[0]
        break
      }

      filterList = filterListNew
    }
  }

  systemLangStr = supportLangDict[selectedLang]
  // console.log("获取系统语言结果：", supportLangDict[selectedLang])

  return systemLangStr
}

// 获取系统语言标识
async function getSystemLangStr() {
  const data = await getSystemConfigLanguage()
  let content = data?.content

  // 如果不能获取到系统语言，则从浏览器获取
  if (!content) {
    content = navigator.language
  }

  // 如果不能获取到语言，则默认使用英文
  if (!content) {
    content = LANG.enUS
  }

  content = content.replaceAll("_", "-")

  return content
}
