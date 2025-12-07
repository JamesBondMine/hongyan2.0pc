import React from "react"
import { useTranslation } from "react-i18next"

import { ReactComponent as RightClickIcon } from "~/App/View/assets/icon-right-click.svg"
import { IconButton } from "~/components"
import { TranslationKey } from "~/i18n"
import { Grid } from "~/system"

/**
 * 设置单元格组件的属性类型定义
 */
export type TSettingsCellProps = {
  // 内容
  content: TranslationKey
  // 描述
  descriptionNode?: TranslationKey
  // 额外信息
  additionalInfo?: TranslationKey
  // 额外节点
  customNode?: React.ReactNode
} & React.ComponentProps<typeof Grid>

/**
 * 设置单元格组件
 */
export const SettingsCell: React.FC<TSettingsCellProps> = ({
  content,
  additionalInfo,
  customNode,
  descriptionNode,
  ...gridProps
}) => {
  const { t } = useTranslation()

  return (
    <Grid container justifyContent="space-between" alignItems="center" {...gridProps}>
      <Grid
        container
        flexDirection={`${descriptionNode ? "column" : "row"}`}
        gap={`${descriptionNode ? "12px" : "0px"}`}
      >
        <Grid color="common.foreground">{t(content)}</Grid>
        {descriptionNode && (
          <Grid color="settingsCell.foregroundContent" typography="settingsCellDescription">
            {t(descriptionNode)}
          </Grid>
        )}
      </Grid>
      {customNode ? (
        customNode
      ) : (
        <Grid container alignItems="center" minWidth={39} justifyContent="flex-end" sx={{ cursor: "pointer" }}>
          {additionalInfo && (
            <Grid color="settingsCell.foregroundContent" typography="settingsCellDescription">
              {t(additionalInfo)}
            </Grid>
          )}
          <IconButton iconNode={<RightClickIcon />} />
        </Grid>
      )}
    </Grid>
  )
}
