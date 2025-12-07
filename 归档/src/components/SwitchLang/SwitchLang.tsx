import { useEffect, useState, type CSSProperties, type FC, useMemo } from "react"
import { useTranslation } from "react-i18next"
import Storage from "store"

import { useLanguage, useSettingState, useStopPropagation } from "~/hooks"
import { LANG, langSelects } from "~/i18n/resources"
import { Grid } from "~/system"
import { getSystemLanguageMatchSync } from "~/utils/language"

import { StyledButton } from "./Button"
import { CustomSelect, StyledOption } from "./Select"

interface SwitchLangProps {
  selectStyle?: CSSProperties
}

/**
 * 切换系统语音
 * @constructor
 */
export const SwitchLang: FC<SwitchLangProps> = (props) => {
  const { i18n, t } = useTranslation()
  const langSelectsList = useMemo<{ label: string; value: string }[]>(() => {
    const systemLang = {
      label: t("系统语言"),
      value: LANG.system,
    }

    const langList = langSelects.map((item) => ({
      label: item.value,
      value: item.key,
    }))

    return [systemLang, ...langList]
  }, [t])
  const [value, setValue] = useState<string>(
    Storage.get("language") ? Storage.get("language") : langSelectsList[0].value,
  )

  const [_, setLanguageKey] = useSettingState("languageKey")

  const [sysLanguage] = useLanguage()
  const handleChange = useStopPropagation((e, newValue) => {
    Storage.set("language", newValue)
    switch (newValue) {
      case LANG.enUS:
        i18n.changeLanguage(LANG.enUS)
        break
      case LANG.zhCN:
        i18n.changeLanguage(LANG.zhCN)
        break
      case LANG.zhTW:
        i18n.changeLanguage(LANG.zhTW)
        break
      case LANG.system:
        i18n.changeLanguage(getSystemLanguageMatchSync(sysLanguage))
        break
      case LANG.vi:
        i18n.changeLanguage(LANG.vi)
        break
      case LANG.yinNi:
        i18n.changeLanguage(LANG.yinNi)
        break
      case LANG.de:
        i18n.changeLanguage(LANG.de)
        break
      case LANG.hr:
        i18n.changeLanguage(LANG.hr)
        break
      case LANG.ru:
        i18n.changeLanguage(LANG.ru)
        break
      case LANG.sv:
        i18n.changeLanguage(LANG.sv)
        break
      case LANG.cs:
        i18n.changeLanguage(LANG.cs)
        break
      case LANG.fa:
        i18n.changeLanguage(LANG.fa)
        break
      case LANG.es:
        i18n.changeLanguage(LANG.es)
        break
      default:
        i18n.changeLanguage(`${getSystemLanguageMatchSync(sysLanguage)}`)
    }

    setValue(newValue as string)
  })

  useEffect(() => {
    setLanguageKey(value)
  }, [value, setLanguageKey])

  return (
    <Grid container flexWrap={"nowrap"} alignItems={"center"}>
      <CustomSelect
        value={value}
        onChange={(e, newValue) => handleChange(e, newValue)}
        buttonNode={StyledButton}
        style={{
          display: "inline-flex",
          height: 29,
          lineHeight: "29px",
          borderRadius: 4,
          backgroundColor: "groupSending.addSideBar.bgcolor",
          ...props?.selectStyle,
        }}
      >
        {langSelectsList.map((item) => {
          return (
            <StyledOption
              key={item.value}
              value={item.value}
              style={{
                listStyleType: "none",
                minWidth: 94,
                whiteSpace: "nowrap",
              }}
            >
              {item.label}
            </StyledOption>
          )
        })}
      </CustomSelect>
    </Grid>
  )
}
