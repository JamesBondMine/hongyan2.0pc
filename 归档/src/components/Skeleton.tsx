import { keyframes } from "@mui/system"

import { Grid } from "~/system"

export const shineAnimation = keyframes`
  0% {
    // transform: translateX(-100%);
    background-position:200% 100%
  }
  100% {
    background-position:-200% 100%
    // transform: translateX(100%);
  }
`

export const Skeleton = () => {
  return (
    <Grid overflow="hidden" bgcolor="settingsHotkeyInput.borderColor" borderRadius={4} width={200} height={200}>
      <Grid
        bgcolor="secondary.main"
        width="100%"
        height="100%"
        sx={{
          position: "relative",
          overflow: "hidden",
          ":before": {
            content: "''",
            position: "absolute",
            inset: 0,
            width: "200%",
            height: "100%",
            backgroundImage: "linear-gradient(45deg, transparent, rgba(255, 255, 255, 0.2), transparent)",
            animation: `${shineAnimation} 2s linear infinite`,
          },
        }}
      />
    </Grid>
  )
}
