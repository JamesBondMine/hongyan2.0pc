import React from "react"

import { LocationMessageType, MessageDirectionType } from "~/entities"
import { useMultipleSelectVisible } from "~/hooks"
import { Grid, Image } from "~/system"
import { useTheme } from "~/theme"
import { OnContextMenuType } from "~/utils/types"

type LocationMessageFragmentProps = {
  message: LocationMessageType
  onContextMenu?: OnContextMenuType
  direction?: MessageDirectionType
}
/**
 * 定位消息最小单元
 * @constructor
 */
export const LocationMessageFragment: React.FC<LocationMessageFragmentProps> = ({ message, onContextMenu }) => {
  const multipleSelectVisible = useMultipleSelectVisible()

  const onOpenMap = () => window.open(`https://uri.amap.com/marker?position=${message.body.lng},${message.body.lat}`)
  const { theme } = useTheme()
  const { locationMessageFragment } = theme.palette

  return (
    <Grid
      width={250}
      bgcolor={locationMessageFragment.bgColor}
      container
      flexDirection="column"
      flexWrap="nowrap"
      borderRadius={4}
      sx={{ cursor: "pointer", overflow: "hidden" }}
      onContextMenu={onContextMenu}
      onClick={multipleSelectVisible ? undefined : onOpenMap}
      boxShadow={`dialog.${theme.palette.mode}`}
      gap={9}
    >
      <Grid container flexDirection="column" px={15} pt={17} gap={4} flexGrow={1}>
        <Grid
          typography="locationTitle"
          width="100%"
          display="block"
          textOverflow="ellipsis"
          color="locationMessageFragment.titleColor"
          whiteSpace="nowrap"
          sx={{ overflow: "hidden" }}
        >
          {message.body.name}
        </Grid>
        <Grid
          typography="locationDescription"
          width="100%"
          display="block"
          color={locationMessageFragment.descriptionColor}
          overflow="hidden"
          whiteSpace="nowrap"
          textOverflow="ellipsis"
        >
          {message.body.details}
        </Grid>
      </Grid>
      <Image
        width="100%"
        height={90}
        sx={{
          objectFit: "cover",
        }}
        src={message.body.cImg}
      />
    </Grid>
  )
}
