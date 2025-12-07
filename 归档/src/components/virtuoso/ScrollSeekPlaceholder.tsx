import type { FC, CSSProperties } from "react"

import { Box } from "~/system"
import { useTheme } from "~/theme"

interface ScrollSeekPlaceholderProps {
  height?: number
  style?: CSSProperties
  color?: string
}

export const ScrollSeekPlaceholder: FC<ScrollSeekPlaceholderProps> = ({ height = 50, style, color }) => {
  const { theme } = useTheme()
  const backgroundColor = theme.palette.mode === "dark" ? "#737780" : "#eee"

  return (
    <Box
      color={color || backgroundColor}
      style={{
        height,
        padding: "0 15px",
        boxSizing: "border-box",
        display: "flex",
        alignItems: "center",
        ...style,
      }}
    >
      <div
        style={{ display: "inline-flex", width: 39, height: 39, borderRadius: "50%", backgroundColor: "currentcolor" }}
      />
      <div
        style={{
          display: "inline-flex",
          borderRadius: 2,
          backgroundColor: "currentcolor",
          height: 16,
          marginLeft: 8,
          flex: 1,
        }}
      />
    </Box>
  )
}
