import { useTranslation } from "react-i18next"

import type { TranslationKey } from "~/i18n"
import { Grid } from "~/system"

import { ContextMenu } from "./ContextMenu"

/**
 * 单项菜单属性，可传入除 children 外的 ContextMenu 的属性
 */
export type SimpleMenuProps = {
  // 翻译键
  translationKey: TranslationKey
} & Omit<React.ComponentProps<typeof ContextMenu>, "children">

/**
 * 单项菜单
 *
 * @param props 单项菜单属性
 * @returns 单项菜单节点
 */
export const SimpleMenu: React.FC<SimpleMenuProps> = ({ translationKey, ...contextMenuProps }) => {
  const { t } = useTranslation()

  return (
    <ContextMenu sx={{ cursor: "pointer" }} {...contextMenuProps}>
      <Grid container px={20} py={8}>
        {t(translationKey)}
      </Grid>
    </ContextMenu>
  )
}
