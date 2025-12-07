import { useTranslation } from "react-i18next"

import { TranslationKey } from "~/i18n"
import { Grid, Strong } from "~/system"

export type AuthMethodCardProps = {
  iconNode: React.ReactNode
  method: TranslationKey
  descriptions: TranslationKey
} & React.ComponentProps<typeof Grid>

export const AuthMethodCard: React.FC<AuthMethodCardProps> = ({ iconNode, method, descriptions, ...gridProps }) => {
  const { t } = useTranslation()

  return (
    <Grid
      container
      flexGrow={1}
      bgcolor="#FFFFFF"
      borderRadius={14}
      border={1}
      alignItems="center"
      borderColor="primary.main"
      px={20}
      py={12}
      gap={12}
      sx={{
        cursor: "pointer",
      }}
      {...gridProps}
    >
      <Grid
        container
        justifyContent="center"
        alignItems="center"
        width={44}
        height={44}
        bgcolor="primary.main"
        borderRadius={10}
      >
        {iconNode}
      </Grid>
      <Grid container flexDirection="column" gap={4}>
        <Strong>{t(method)}</Strong>
        <Grid fontSize={14} color="#999999">
          {t(descriptions)}
        </Grid>
      </Grid>
    </Grid>
  )
}
