import { forwardRef, useMemo } from "react"

import { NumericBadge } from "~/components"
import { Grid, Box } from "~/system"
import { useTheme } from "~/theme"

/**
 * 面版控制按钮属性
 */
export type PanelControlButtonProps = {
  // 是否被选中
  selected: boolean
  // 数字气泡
  numericBadge: number
  // 点击回调
  onClick: () => void
  // 图标节点
  icon: React.ReactNode
  // 选中图标节点
  iconSelected?: React.ReactNode
  // 名称
  name?: string
  // 上色模式
  colorMode?: "fill" | "stroke"
  // 显示背景色
  bgcolored?: boolean
  // 双击事件
  onDoubleClick?: () => void
  // 右键事件
  onContextMenu?: (event: any) => void
}

/**
 * 面版控制按钮
 *
 * @param props 面版控制按钮属性
 * @returns 面版控制按钮节点
 */
export const PanelControlButton = forwardRef<HTMLDivElement, PanelControlButtonProps>(
  (
    {
      selected,
      numericBadge,
      onClick,
      icon,
      iconSelected,
      name,
      colorMode = "fill",
      bgcolored,
      onDoubleClick,
      onContextMenu,
    },
    forwardedRef,
  ) => {
    const { theme } = useTheme()
    const foregroundColor = useMemo(() => {
      const { foreground, foregroundSelected } = theme.palette.panelControlButton

      return selected ? foregroundSelected : foreground
    }, [selected, theme])

    return (
      <Grid
        ref={forwardedRef}
        className="panel-control-button"
        container
        flexDirection="column"
        alignItems="center"
        justifyContent="center"
        height={56}
        mt={10}
        onClick={onClick}
        onDoubleClick={onDoubleClick}
        onContextMenu={onContextMenu}
        bgcolor={bgcolored ? `panelControlButton.${selected ? "backgroundSelected" : "background"}` : undefined}
        sx={{
          flexShrink: 0,
          cursor: "pointer",
          "& svg *": { [colorMode]: foregroundColor },
        }}
      >
        <NumericBadge
          number={numericBadge}
          sx={{
            transform: "scale(0.5) translateX(100%) translateX(-22px) translateY(-50%) translateY(11px)",
            transformOrigin: "top right",
          }}
        >
          {selected ? iconSelected : icon}
        </NumericBadge>
        {name && (
          <Box typography="entityCardContent" color="entityCard.foregroundContent" fontSize={10} mt={2}>
            {name}
          </Box>
        )}
      </Grid>
    )
  },
)
