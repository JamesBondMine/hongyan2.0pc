import { useSize } from "ahooks"
import { useMemo, useRef } from "react"

import { Grid } from "~/system"

/**
 * 标签颜色
 */
export type TagColor =
  | "PRIMARY" // 主色调
  | "SECONDARY" // 副色调
  | "NORMAL" // 普通色调

/**
 * 标签属性
 */
export type TagProps = {
  // 标签颜色
  color?: TagColor
  // 标签内容
  children: React.ReactNode
}

/**
 * 标签
 *
 * @param props 标签属性
 * @returns 标签节点
 */
export const Tag: React.FC<TagProps> = ({ color, children }) => {
  const tagRef = useRef<HTMLDivElement>(null)
  const tagSize = useSize(tagRef)
  const containerSize = useMemo(
    () => ({
      width: tagSize ? tagSize.width / 2 : 0,
      height: tagSize ? tagSize.height / 2 : 0,
    }),
    [tagSize],
  )

  return (
    <Grid container style={containerSize}>
      <Grid
        ref={tagRef}
        container
        alignItems="center"
        justifyContent="center"
        flexShrink={0}
        px={12}
        py={8}
        borderRadius={8}
        typography="tag"
        color={color && `${color.toLowerCase()}.foregroundTag`}
        bgcolor={color && `${color.toLowerCase()}.backgroundTag`}
        visibility={tagSize ? "visible" : "hidden"}
        sx={{
          transform: "scale(0.5)",
          transformOrigin: "top left",
        }}
      >
        {children}
      </Grid>
    </Grid>
  )
}
