import { Grid } from "~/system"

export type TErrorCallProps = {
  text: string
  iconNode?: React.ReactNode
} & React.ComponentProps<typeof Grid>

export const ErrorCall: React.FC<TErrorCallProps> = ({ text, iconNode, ...gridProps }) => {
  return (
    <Grid container {...gridProps} gap={4} alignItems={"center"} fontSize={12}>
      {text}
      {iconNode && iconNode}
    </Grid>
  )
}
