import { ButtonProps, Button as GenericButton } from "~/components"

/**
 * 登录页按钮
 *
 * @param props 登录页按钮属性
 * @returns 登录页按钮节点
 */
export const Button: React.FC<ButtonProps> = ({ sx: buttonSx, ...buttonProps }) => (
  <GenericButton
    color="PRIMARY"
    sx={{ height: 50, borderRadius: 14, fontSize: 16, fontWeight: 500, ...buttonSx }}
    {...buttonProps}
  />
)
