import React from "react"
import { useTranslation } from "react-i18next"

import { Divider } from "~/components"
import { TranslationKey } from "~/i18n"
import { Grid } from "~/system"

export type TSettingsCardProps = {
  id: string
  title: TranslationKey
  children?: React.ReactNode
} & React.ComponentProps<typeof Grid>

export const SettingsCard: React.FC<TSettingsCardProps> = ({ id, title, children, ...gridProps }) => {
  const { t } = useTranslation()

  return (
    <section id={id}>
      <Grid container flexDirection="column" gap={30} p={20} {...gridProps}>
        <Grid typography="settingsCardTitle" color="common.foreground">
          {t(title)}
        </Grid>
        {children && children}
      </Grid>
      <Divider my={0} borderBottom={2} />
    </section>
  )
}
