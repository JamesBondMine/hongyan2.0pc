import { useContext } from "react"

import defaultFriendImage from "~/components/assets/default-friend-avatar.png"
import { useCurrentUser } from "~/hooks"
import { ZeGoContext } from "~/Provider/ZegoProvider"
import { ReceiveUserInfo } from "~/services/java/biz-sdk/type"
import { Box, Grid, Image } from "~/system"
import { makeFileUrl } from "~/utils"

import { ParticipantStatusIndicator } from "./ParticipantStatusIndicator"

export const ParticipantWidget = ({ participant }: { participant: ReceiveUserInfo }) => {
  const currentUser = useCurrentUser()
  const { receiveUserStatusMap } = useContext(ZeGoContext)
  const onImageError = (e: React.SyntheticEvent<HTMLImageElement, Event>) => {
    e.currentTarget.src = defaultFriendImage
  }

  return (
    <Box
      width="100%"
      height="100%"
      position="relative"
      borderRadius={2}
      overflow="hidden"
      sx={{ aspectRatio: 1 }} // TODO: 在 chrome 浏览器属性并未生效
      maxWidth={(365 - 1) / 2}
    >
      <Image
        src={participant?.avatar ? makeFileUrl(participant?.avatar) : defaultFriendImage}
        sx={{
          position: "absolute",
          inset: 0,
          width: "100%",
          height: "100%",
          objectFit: "cover",
        }}
        onError={onImageError}
      />
      {participant.userUid !== currentUser?.id && (
        <Grid
          container
          alignItems="center"
          justifyContent="center"
          flexDirection="column"
          width="100%"
          height="100%"
          bgcolor="rgba(0, 0, 0, .5)"
          position="absolute"
          pt={30}
          zIndex={2}
        >
          <Grid fontSize={16} color={"#FFF"}>
            {participant.nickname}
          </Grid>
          <ParticipantStatusIndicator participantsStatus={receiveUserStatusMap[participant.userUid]} />
        </Grid>
      )}
    </Box>
  )
}
