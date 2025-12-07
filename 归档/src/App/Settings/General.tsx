import { useCallback, useState } from "react"
import { useTranslation } from "react-i18next"
import Storage from "store"

import { CustomSelect, StyledOption } from "~/components"
import { useSettingState } from "~/hooks"
import { LANG, langSelects, lng } from "~/i18n/resources"
import { Grid } from "~/system"
import { getSystemLanguageMatchSync } from "~/utils/language"

import { TopBack, StyleSection } from "./components"
import { SettingsCell } from "./components"

export const General: React.FC = () => {
  const [languageKey, setLanguageKey] = useSettingState("languageKey", true)
  const { t, i18n } = useTranslation()
  const [selectLanguage, setSelectLanguage] = useState<string>(
    Storage.get("language") || languageKey || i18n.language || lng,
  )

  const seletedLanguage = [{ key: LANG.system, value: t("系统语言") }, ...langSelects]

  const onSelectingLanguage = useCallback(
    (_: React.MouseEvent | React.KeyboardEvent | React.FocusEvent | null, value: any) => {
      Storage.set("language", value)
      i18n.changeLanguage(getSystemLanguageMatchSync(value))

      setSelectLanguage(value as string)
      setLanguageKey(value)
    },
    [setLanguageKey],
  )

  return (
    <StyleSection>
      <TopBack title={t("通用")} />
      <Grid container color="accountSecurity.foreground" flexDirection="column" px={20}>
        <SettingsCell
          content="设置中心显示语言"
          customNode={
            <CustomSelect
              style={{
                width: 210,
                borderRadius: 4,
                height: 38,
                lineHeight: "38px",
                fontSize: 14,
                whiteSpace: "nowrap",
              }}
              onChange={onSelectingLanguage}
              value={selectLanguage}
            >
              <Grid container flexDirection="column" gap={12} p={10}>
                {seletedLanguage.map((item) => (
                  <StyledOption key={item.key} value={item.key} style={{ maxWidth: 180, fontSize: 14 }}>
                    {item.value}
                  </StyledOption>
                ))}
              </Grid>
            </CustomSelect>
          }
        />
      </Grid>
    </StyleSection>
  )
}
