import { Grid } from "~/system"

export type GlobalSearchTitleProps = {
  title: string
}
export const GlobalSearchTitle: React.FC<GlobalSearchTitleProps> = ({ title }) => {
  return (
    <Grid container alignItems="center" gap={6}>
      <Grid color="globalSearchTitle.foregroundTitle" typography="globalSearchTitle">
        {title}
      </Grid>
      <Grid container flexGrow={1} flexShrink={0} height="1px" bgcolor="globalSearchTitle.backgroundColorDivider" />
    </Grid>
  )
}
