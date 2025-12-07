import i18n from "i18next"
import { initReactI18next } from "react-i18next"
import Storage from "store"

import { getSystemLanguageMatch, getSystemLanguageMatchSync } from "~/utils/language"

import { lng, resources } from "./resources"

// getSystemLanguageStr().then((language) => {
//   Storage.set("language", language)
//   i18n.changeLanguage(language)
// })

// let systemLanguageStr = getSystemLanguageMatchSync()

// if (!systemLanguageStr) {
//   getSystemLanguageMatch().then((language) => {
//     systemLanguageStr = language
//   })
// }

// console.log("====systemLanguageStr", systemLanguageStr)
// i18n.changeLanguage(language)

// 加载国际化配置
export const i18nInit = () => {
  if (!Storage.get("language") || !getSystemLanguageMatchSync()) {
    Storage.set("language", Storage.get("language") || "system")
    getSystemLanguageMatch().then((language) => {
      i18n.changeLanguage(language)
    })
  }

  return i18n.use(initReactI18next).init({ resources, lng: getSystemLanguageMatchSync(Storage.get("language")) || lng })
}
export * from "./resources"
