import { Grid } from "~/system"

export type AuthButtonGroupProps = { leftText: string; rightText: string } & React.ComponentProps<typeof Grid>

export const AuthButtonGroup: React.FC<AuthButtonGroupProps> = ({ leftText, rightText, ...gridProps }) => {
  return (
    <Grid container justifyContent="center" gap={5} {...gridProps}>
      <Grid color="#999999">{leftText}</Grid>
      <Grid color="primary.main" sx={{ cursor: "pointer" }}>
        {rightText}
      </Grid>
    </Grid>
  )
}
