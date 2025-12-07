import React from "react"

import { Grid } from "~/system"

type SingleLineEllipsisGridProps = React.ComponentProps<typeof Grid>
/**
 * 单行溢出隐藏Grid
 * @param props
 * @constructor
 */
export const SingleLineEllipsisGrid: React.FC<SingleLineEllipsisGridProps> = (props) => {
  return <Grid overflow="hidden" whiteSpace="nowrap" textOverflow="ellipsis" {...props} />
}
