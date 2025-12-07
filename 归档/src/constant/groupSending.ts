import { TranslationKey } from "~/i18n"

export type SelectType = {
  label: TranslationKey
  value: string
}
export const selects: SelectType[] = [
  {
    label: "文本",
    value: "1",
  },
  {
    label: "附件",
    value: "2",
  },
]
