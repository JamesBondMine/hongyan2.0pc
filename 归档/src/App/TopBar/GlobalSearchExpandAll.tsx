import { useTranslation } from "react-i18next"

import { Grid } from "~/system"

export type GlobalSearchExpandAllProps = {
  entities: number
} & React.ComponentProps<typeof Grid>

/**
 * 全局搜索展开全部组件
 *
 * @returns 全局搜索展开全部组件
 */

export const GlobalSearchExpandAll: React.FC<GlobalSearchExpandAllProps> = ({ entities, ...gridProps }) => {
  const { t } = useTranslation()

  return (
    <Grid textAlign="center" typography="expandAll" sx={{ cursor: "pointer" }} {...gridProps}>{`${t(
      "全局搜索结果展开全部",
    )}(${entities})`}</Grid>
  )
}
