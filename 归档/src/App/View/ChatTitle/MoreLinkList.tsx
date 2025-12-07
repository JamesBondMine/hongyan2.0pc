import { useContext } from "react"

import { LinkAvatar } from "~/App/View/ChatTitle/LinkAvatar"
import { CustomLinkContext } from "~/Provider/CustomLinkProvider"
import { TagFromServer } from "~/services/java/biz-sdk/CustomUrlService"
import { Grid } from "~/system"
export type Link = Partial<TagFromServer>
export const MoreCustomLinks = (props: any) => {
  const { handleClickLink } = useContext(CustomLinkContext)
  const { links } = props

  return (
    <Grid
      bgcolor={"linkContainer.settings.bgcolor"}
      height={198}
      sx={{
        width: "calc(100% - 40px)",
        overflow: "auto",
      }}
      borderRadius={6}
      mx={20}
      mt={5}
    >
      <Grid>
        {links.map((link: Link) => {
          return (
            <Grid
              key={link.tagId}
              container
              mx={20}
              alignItems={"center"}
              height={40}
              borderBottom={1}
              borderColor={"linkContainer.settings.borderColor"}
              sx={{ cursor: "pointer" }}
            >
              <Grid flex={1} mx={10} container alignItems={"center"} onClick={() => handleClickLink?.(link)}>
                <LinkAvatar link={link} />
                <Grid mx={10}>{link.tagName}</Grid>
              </Grid>
            </Grid>
          )
        })}
      </Grid>
    </Grid>
  )
}
