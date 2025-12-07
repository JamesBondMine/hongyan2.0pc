import { forwardRef } from "react"

import { SvgIcon } from "~/icons"
import { Button as MUIButton } from "~/system"

// import { ReactComponent as LoadingCicleSvg } from "./assets/loading-circle.svg"

/**
 * 文本颜色
 */
export type ButtonColor =
  | "PRIMARY" // 主色调
  | "SECONDARY" // 副色调
  | "ERROR"

/**
 * 按钮属性，可传入 MUIButton 的属性
 */
export type ButtonProps = {
  // 文本颜色
  color?: ButtonColor
  buttonStyle?: object
  loading?: boolean
} & React.ComponentProps<typeof MUIButton>

/**
 * 按钮
 *
 * @param props 按钮属性
 * @returns 按钮节点
 */
export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ color, children, loading = false, sx: buttonBaseSx, buttonStyle, ...buttonBaseProps }, forwardedRef) => (
    <MUIButton
      ref={forwardedRef}
      className="zero-button"
      sx={{
        py: 12,
        borderRadius: 6,
        boxSizing: "border-box",
        minWidth: 72,
        fontSize: 14,
        lineHeight: 20,
        bgcolor: color && `${color.toLowerCase()}.main`,
        color: color && `${color.toLowerCase()}.contrastText`,
        typography: "button",
        cursor: "pointer",
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        "&[disabled]": {
          opacity: 0.6,
          cursor: "not-allowed",
        },
        ...buttonBaseSx,
      }}
      {...buttonBaseProps}
      {...buttonStyle}
    >
      {loading && <SvgIcon type="icon-loading" spin color="#fff" size={14} style={{ marginRight: 6 }} />}
      {children}
    </MUIButton>
  ),
)

// const BtnLoadingSvg = () => {
//   const LoadingBox = styled(Box)(
//     () => `
//       @keyframes spin {
//         0% { transform: rotate(0deg) };
//         100% { transform: rotate(360deg) }
//       }
//       transform-origin:center center;
//       animation: spin 1s linear infinite;
//       margin-right:5px;
//   `,
//   )
//
//   return (
//     <LoadingBox>
//       <LoadingCicleSvg width={14} height={14} />
//     </LoadingBox>
//   )
// }
