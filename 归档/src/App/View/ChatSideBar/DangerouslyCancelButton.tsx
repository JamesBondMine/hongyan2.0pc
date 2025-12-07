import React, { CSSProperties } from "react"

import { Grid } from "~/system"

/**
 * `DangerouslyCancelButton` 组件：一个具有预定义样式的危险操作按钮（例如删除按钮）。
 *
 * @param {Object} props 组件的属性对象
 * @param {Function} props.onClick 点击按钮时触发的事件处理函数
 * @param {React.ReactNode} props.children 需要渲染的子元素（例如按钮的标签文本）
 *
 * @returns {React.ReactElement} 返回配置好的具有危险样式（红色）的按钮组件
 */
export const DangerouslyCancelButton: React.FC<{
  onClick: (e?: any) => void
  sx?: CSSProperties
  children: React.ReactNode
}> = ({ onClick, sx, children }) => (
  <Grid
    container
    // bgcolor="common.background"
    alignItems="center"
    justifyContent="center"
    color="error.main"
    width="100%"
    height={52}
    sx={{ cursor: "pointer", ...sx }}
    boxShadow="0px -3px 40px rgba(157, 148, 160, 0.12)"
    onClick={onClick}
  >
    {children}
  </Grid>
)
