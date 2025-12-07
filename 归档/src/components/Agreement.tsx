import { MouseEvent, useCallback } from "react"
import { useTranslation } from "react-i18next"

import { TranslationKey } from "~/i18n"
import { Grid } from "~/system"

/**
 * Agreement组件的Props类型定义。
 */
export type AgreementProps = {
  /**
   * 内容的翻译键。
   */
  content: TranslationKey
  /**
   * 点击事件处理函数。
   * @param event - 鼠标点击事件对象
   */
  onClick?: (event: MouseEvent<HTMLDivElement>) => void
} & React.ComponentProps<typeof Grid>

/**
 * Agreement组件。
 * @param props - Agreement组件的Props
 *
 * @returns {JSX.Element} - Agreement组件
 */
export const Agreement: React.FC<AgreementProps> = ({ content, onClick, ...gridProps }) => {
  const { t } = useTranslation()

  /**
   * onClick事件处理函数的代理。
   * @param event - 鼠标点击事件对象
   */
  const onClickProxy = useCallback(
    (event: MouseEvent<HTMLDivElement>) => {
      onClick && onClick(event)
    },
    [onClick],
  )

  return (
    <Grid
      color="primary.main"
      typography="agreement"
      onClick={onClickProxy}
      sx={{
        cursor: "pointer",
      }}
      {...gridProps}
    >
      {content && `${t(content)}`}
    </Grid>
  )
}
