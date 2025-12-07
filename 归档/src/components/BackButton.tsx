import { useTheme } from "~/theme"

import { ReactComponent as BackIcon } from "./assets/icon-back.svg"
import { IconButton } from "./IconButton"

/**
 * 返回上一步按钮属性，等同于 IconButton 的属性（不需要传入 iconNode）
 */
export type BackButtonProps = Optional<React.ComponentProps<typeof IconButton>, "iconNode">

/**
 * 返回上一步按钮
 *
 * @param iconButtonProps 返回上一步按钮属性
 * @returns 返回上一步按钮节点
 */
export const BackButton: React.FC<BackButtonProps> = (iconButtonProps) => {
  const { theme } = useTheme()

  return (
    <IconButton
      iconNode={iconButtonProps?.iconNode ? iconButtonProps?.iconNode : <BackIcon />}
      sx={{
        "& svg path": {
          stroke: theme.palette.common.foreground,
        },
      }}
      {...iconButtonProps}
    />
  )
}
