import { IconButton } from "~/components"
import { Box, Grid } from "~/system"

export const CallActionButton = ({
  title,
  icon,
  background,
  enabled,
  onClick,
}: {
  title: string
  background: string
  icon: React.ReactNode
  enabled?: boolean
  onClick?: () => void
}) => {
  return (
    <Grid container flexDirection="column" alignItems="center" gap={10}>
      <IconButton
        sx={{
          width: 48,
          height: 48,
          justifyContent: "center",
          borderRadius: "100%",
          background: enabled ? "white" : background,
          "& svg path": {
            fill: enabled ? "#333" : undefined,
          },
        }}
        iconNode={icon}
        onClick={onClick}
      />

      <Box color="voiceCallDialog.mainColor" typography="common">
        {title}
      </Box>
    </Grid>
  )
}
