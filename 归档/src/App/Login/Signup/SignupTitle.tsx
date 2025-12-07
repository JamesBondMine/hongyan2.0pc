import { Grid } from "~/system"

export type SignupTitleProps = {
  title: string
}

export const SignupTitle: React.FC<SignupTitleProps> = ({ title }) => (
  <Grid mt={24} mb={20} fontSize={24} fontWeight={500}>
    {title}
  </Grid>
)
