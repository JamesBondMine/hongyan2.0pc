import { useTranslation } from "react-i18next"

import { useIsMobile } from "~/hooks"
import type { TranslationKey } from "~/i18n"
import { Grid, Image } from "~/system"
import { useTheme } from "~/theme"

/**
 * 空列表图片属性
 */
export type EmptyImageProps = {
  // 白天图片地址
  lightSrc: string
  // 黑夜图片地址
  darkSrc: string
  // 翻译键
  translationKey: TranslationKey
  sx?: any
}

/**
 * 空列表图片
 *
 * @param props 空列表图片属性
 * @returns 空列表图片节点
 */
export const EmptyImage: React.FC<EmptyImageProps> = ({ lightSrc, darkSrc, translationKey, sx = {} }) => {
  const { t } = useTranslation()
  const { mode } = useTheme()
  const isMobile = useIsMobile()

  return (
    <Grid display={"flex"} sx={{ height: "100%", overflow: "hidden" }}>
      <Grid
        container
        flexDirection="column"
        flexGrow={1}
        alignItems="center"
        justifyContent="center"
        gap={20}
        sx={{ transform: "translateY(-10vh)", ...sx }}
      >
        <Image
          src={mode === "DARK" ? darkSrc : lightSrc}
          sx={{
            maxWidth: isMobile ? "90%" : "50%",
            maxHeight: isMobile ? "90%" : "50%",
            width: isMobile ? "90%" : "50%",
          }}
        />
        <Grid color="#4791FF" fontSize={14} lineHeight="16px">
          {t(translationKey)}
        </Grid>
      </Grid>
    </Grid>
  )
}
