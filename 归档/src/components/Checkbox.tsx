import { Box } from "~/system"
import { useTheme } from "~/theme"

import { ReactComponent as SelectedIcon } from "./assets/icon-selected.svg"
import { ReactComponent as UnselectedIcon } from "./assets/icon-unselected.svg"

/**
 * 选择框属性，可传入 Grid 的属性
 */
export type CheckboxProps = {
  // 是否选中
  checked?: boolean
  // 是否禁用
  disabled?: boolean
  onClick?: (e: any, checked: boolean) => void
} & Omit<React.ComponentProps<typeof Box>, "onClick">

/**
 * 选择框
 *
 * @param props 选择框属性
 * @returns 选择框节点
 */
export const Checkbox: React.FC<CheckboxProps> = ({
  checked,
  disabled,
  onClick,
  width = 16,
  height = 16,
  ...gridProps
}) => {
  const { theme } = useTheme()

  const onClickCheckbox = (e: any) => {
    if (disabled) {
      return
    }

    onClick?.(e, !!checked)
  }

  return (
    <Box
      component="span"
      width={width}
      height={height}
      display="inline-block"
      sx={{
        cursor: "pointer",
        "& > svg": {
          width,
          height,
          ...(disabled && {
            path: {
              fill: theme.palette.disabled.background,
            },
          }),
        },
      }}
      {...gridProps}
      onClick={onClickCheckbox}
    >
      {checked ? <SelectedIcon /> : <UnselectedIcon />}
    </Box>
  )
}
