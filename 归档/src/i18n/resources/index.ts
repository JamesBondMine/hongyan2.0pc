import { assert, Equals } from "tsafe"

import cs from "./cs.json"
import de from "./de.json"
import en from "./en.json"
import errorCodeCs from "./errorcode/cs.json"
import errorCodeDe from "./errorcode/de.json"
import errorCodeEn from "./errorcode/en.json"
import errorCodeEs from "./errorcode/es.json"
import errorCodeFa from "./errorcode/fa.json"
import errorCodeHr from "./errorcode/hr.json"
import errorCodeRu from "./errorcode/ru.json"
import errorCodeSv from "./errorcode/sv.json"
import errorCodeVi from "./errorcode/vi.json"
import errorCodeYinNi from "./errorcode/yin-Ni.json"
import errorCodeZhHansF from "./errorcode/zh-Hans-F.json"
import errorCodeZhHans from "./errorcode/zh-Hans.json"
import es from "./es.json"
import fa from "./fa.json"
import hr from "./hr.json"
import ru from "./ru.json"
import sv from "./sv.json"
import vi from "./vi.json"
import yinNi from "./yin-Ni.json"
import zhHansF from "./zh-Hans-F.json"
import zhHans from "./zh-Hans.json"

const enResData = { ...en, ...errorCodeEn }
const viResData = { ...vi, ...errorCodeVi }
const zhHansFResData = { ...zhHansF, ...errorCodeZhHansF }
const zhHansResData = { ...zhHans, ...errorCodeZhHans }
const yinNiResData = { ...yinNi, ...errorCodeYinNi }
const deResData = { ...de, ...errorCodeDe }
const esResData = { ...es, ...errorCodeEs }
const hrResData = { ...hr, ...errorCodeHr }
const ruResData = { ...ru, ...errorCodeRu }
const svResData = { ...sv, ...errorCodeSv }
const csResData = { ...cs, ...errorCodeCs }
const faResData = { ...fa, ...errorCodeFa }

assert<Equals<typeof enResData, typeof zhHansResData>>()
assert<Equals<typeof viResData, typeof zhHansResData>>()
assert<Equals<typeof zhHansFResData, typeof zhHansResData>>()
assert<Equals<typeof yinNiResData, typeof zhHansResData>>()
assert<Equals<typeof deResData, typeof zhHansResData>>()
assert<Equals<typeof hrResData, typeof zhHansResData>>()
assert<Equals<typeof ruResData, typeof zhHansResData>>()
assert<Equals<typeof svResData, typeof zhHansResData>>()
assert<Equals<typeof csResData, typeof zhHansResData>>()
assert<Equals<typeof faResData, typeof zhHansResData>>()

export const defaultNS: "translation" = "translation" as const
export const LANG = {
  enUS: "en",
  zhCN: "zh-Hans",
  zhTW: "zh-Hant",
  system: "system",
  vi: "vi",
  yinNi: "id",
  de: "de",
  hr: "hr",
  ru: "ru",
  sv: "sv",
  cs: "cs",
  fa: "fa",
  es: "es",
}
export const langSelects = [
  { key: LANG.zhCN, value: "简体中文" },
  { key: LANG.zhTW, value: "繁體中文" },
  { key: LANG.enUS, value: "English" },
  { key: LANG.vi, value: "Tiếng Việt" },
  { key: LANG.yinNi, value: "Indonesia" },
  { key: LANG.de, value: "Das ist Deutsch." }, // 德语
  { key: LANG.hr, value: "hrvatski" }, // 克罗地亚
  { key: LANG.ru, value: "Русский" }, // 俄语
  { key: LANG.sv, value: "Svenska" }, // 瑞典语
  { key: LANG.cs, value: "čeština" }, // 捷克语
  { key: LANG.fa, value: "فارسی" }, // 波斯语
  { key: LANG.es, value: "Español" }, // 西班牙语
]

export const resources = {
  [LANG.zhCN]: { translation: zhHansResData },
  [LANG.zhTW]: { translation: zhHansFResData },
  [LANG.enUS]: { translation: enResData },
  [LANG.vi]: { translation: viResData },
  [LANG.yinNi]: { translation: yinNiResData },
  [LANG.de]: { translation: deResData },
  [LANG.hr]: { translation: hrResData },
  [LANG.ru]: { translation: ruResData },
  [LANG.sv]: { translation: svResData },
  [LANG.cs]: { translation: csResData },
  [LANG.fa]: { translation: faResData },
  [LANG.es]: { translation: esResData },
} as const
export const lng: "en" = "en" as const

export type LanguageKey = keyof typeof resources
export type TranslationKey = keyof typeof zhHansResData
