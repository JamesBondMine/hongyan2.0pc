import { useLayoutEffect, useState } from "react"

import { LANG } from "~/i18n"
import { getSystemLanguageMatch, getSystemLanguageMatchSync } from "~/utils/language"

let systemLanguageStr = getSystemLanguageMatchSync()

export const getSystemLanguageStr = async () => {
  if (!systemLanguageStr) {
    systemLanguageStr = await getSystemLanguageMatch()

    return systemLanguageStr
  }

  return systemLanguageStr
}

export const useLanguage = () => {
  const [languageStr, setLanguageStr] = useState<string>(systemLanguageStr)
  useLayoutEffect(() => {
    if (!systemLanguageStr) {
      getSystemLanguageStr().then((res) => {
        systemLanguageStr = res
        setLanguageStr(res)
      })
    }
  }, [])

  return [languageStr]
}
