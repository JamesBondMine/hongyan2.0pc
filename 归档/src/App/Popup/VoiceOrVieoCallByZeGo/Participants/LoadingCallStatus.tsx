import { Grid } from "~/system"
import { JumpingCircle } from "~/utils"

export const LoadingCallStatus = () => {
  return (
    <Grid container alignItems="center" gap={5}>
      {[...Array(6)].map((_, i) => {
        return (
          <>
            <JumpingCircle key={i} style={{ animationDelay: `${i * 0.2}s` }} />
          </>
        )
      })}
    </Grid>
  )
}
