import { useContext } from "react"

import { LinkAvatar } from "~/App/View/ChatTitle/LinkAvatar"
import { useCurrentUser } from "~/hooks"
import { CustomLinkContext } from "~/Provider/CustomLinkProvider"
import { TagFromServer } from "~/services/java/biz-sdk/CustomUrlService"
import { Grid } from "~/system"

import { ReactComponent as DeleteIcon } from "./assets/delete.svg"
import { ReactComponent as EditIcon } from "./assets/edit.svg"

export type Link = Partial<TagFromServer>

export const SettingsCustomLinks = (props: any) => {
  const { handleDelete, handleEdit } = useContext(CustomLinkContext)
  const { links } = props
  const currentUser = useCurrentUser()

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
            >
              {/*delete*/}
              <Grid
                container
                alignItems={"center"}
                sx={{
                  cursor: "pointer",
                  color: "linkContainer.settings.deleteColor",
                  "&.disabled": {
                    color: "linkContainer.settings.disabledColor",
                  },
                }}
                className={""}
                onClick={(e) => {
                  e.stopPropagation()
                  handleDelete?.(link)
                }}
              >
                <DeleteIcon />
              </Grid>
              <Grid flex={1} mx={10} container alignItems={"center"} onClick={(event) => event.stopPropagation()}>
                <LinkAvatar link={link} />
                <Grid mx={10}>{link.tagName}</Grid>
              </Grid>
              <Grid
                container
                alignItems={"center"}
                color={"linkContainer.settings.editColor"}
                sx={{ cursor: "pointer" }}
                onClick={(e) => {
                  e.stopPropagation()
                  handleEdit?.(link)
                }}
              >
                <EditIcon />
              </Grid>
            </Grid>
          )
        })}
      </Grid>
    </Grid>
  )
}
