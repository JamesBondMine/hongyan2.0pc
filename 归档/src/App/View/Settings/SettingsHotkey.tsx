import { useTranslation } from "react-i18next"

import { TranslationKey } from "~/i18n"
import { Grid } from "~/system"

export type SettingsHotkeyProps = { title: TranslationKey } & React.ComponentProps<typeof Grid>

export const SettingsHotkey: React.FC<SettingsHotkeyProps> = ({ title, children, ...gridProps }) => {
  const { t } = useTranslation()

  return (
    <Grid container gap={18} {...gridProps}>
      <Grid
        display="inline-block"
        // width={70}
        whiteSpace="nowrap"
        sx={{ textAlignLast: "justify", textAlign: "justify", textJustify: "distrbute-all-lines" }}
        color="common.foreground"
      >
        {t(title)}
      </Grid>
      {children}
    </Grid>
  )
}
