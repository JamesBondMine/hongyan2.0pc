import { Box } from "@mui/system"
import { forwardRef, useMemo } from "react"

export type TooltipProps = React.HTMLAttributes<HTMLDivElement> & {
  // 放置位置
  placement?: "CENTER" | "LEFT" | "RIGHT"
  // 是否为下方显示，因为placement使用LEFT/RIGHT占用BOTTOM，所以需新加字段
  isPlacementBottom?: boolean
}

export const Tooltip = forwardRef<HTMLDivElement, TooltipProps>(
  ({ children, placement, isPlacementBottom, ...props }, forwardedRef) => {
    const transform = useMemo(() => {
      switch (placement) {
        case "LEFT":
          return "90%"
        case "RIGHT":
          return "10%"
        default:
          return "50%"
      }
    }, [placement])

    return (
      <Box
        {...props}
        ref={forwardedRef}
        sx={{
          position: "relative",
          display: "inline-block",
          "--top-offset": "6px",
          "--arrow-size": "9px",
          ":before,:after": {
            position: "absolute",
            left: `${transform}`,
            transform: `translate(-${transform})`,
            bottom: "calc(100% + var(--top-offset))",
            pointerEvents: "none",
            transformOrigin: "top",
          },
          ":after": {
            padding: "5px 8px 7px 8px",
            borderRadius: 5,
            overflow: "hidden",
            content: "attr(title)",
            backgroundColor: "#1F2329",
            display: "none",
            width: "max-content",
            color: "white",
            boxSizing: "border-box",
            fontSize: 9,
            maxWidth: 120,
            whiteSpace: "normal",
            boxShadow: "0 0 .1875rem rgba(0,0,0,.3)",
            marginBottom: "var(--arrow-size)",
            bottom: isPlacementBottom ? -50 : "calc(100% + var(--top-offset))",
          },
          ":before": {
            width: 0,
            height: 0,
            border: "var(--arrow-size) solid transparent",
            borderTopColor: isPlacementBottom ? "transparent" : "#1F2329",
            borderBottomColor: isPlacementBottom ? "#1F2329" : "transparent",
            content: '" "',
            display: "none",
            marginBottom: "calc(var(--arrow-size) * -1)",
            bottom: isPlacementBottom ? -4 : "calc(100% + var(--top-offset))",
          },
          ":hover:after,:hover:before": {
            display: "inline-block",
          },
        }}
      >
        {children}
      </Box>
    )
  },
)
