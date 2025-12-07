import React from "react"

import { Grid } from "~/system"

type ProcessProps = {
  progress: number
  width?: number | string
  height?: number | string
}
/**
 * 上传、下载进度条
 * @param progress
 * @constructor
 */
export const Progress: React.FC<ProcessProps> = ({ progress, width = 48, height = 48 }) => {
  return (
    <Grid
      container
      alignItems="center"
      width={width}
      height={height}
      bgcolor="progress.bgcolor"
      position="absolute"
      top="50%"
      left="50%"
      sx={{ transform: "translate(-50%,-50%)" }}
      justifyContent="center"
      zIndex={9}
    >
      <Grid color="progress.color" typography="fileMessageFragmentFileSize">
        {progress}%
      </Grid>
    </Grid>
  )
}
