import React from "react"
import { useTranslation } from "react-i18next"

import { Divider, EntityCard } from "~/components"
import type { CardMessageType } from "~/entities"
import { useGetUser, useGetUserById, useMultipleSelectVisible } from "~/hooks"
import { useInvokeFriendProfileDialog } from "~/hooks/useInvokeFriendProfileDialog"
import { getUserById } from "~/StateManager"
import { useAppDispatch, usersSlice } from "~/store"
import { Grid } from "~/system"

import QrCodeView from "../../QrCodeView"

type CardCollectProps = {
  message: CardMessageType
}
/**
 * 名片消息收藏
 * @constructor
 */
export const CardCollect: React.FC<CardCollectProps> = ({ message }) => {
  const { t } = useTranslation()
  const multipleSelectVisible = useMultipleSelectVisible()
  const {
    userId,
    headPicUrl: avatar,
    userName: username,
    nickName: nickname,
    ext,
    //当ext为 "qrcodeGroupCard",存放的GroupId
    url,
  } = message.body
  const { onClick, cardRef } = useInvokeFriendProfileDialog(userId)
  const dispatch = useAppDispatch()
  // const getUser = useGetUser()

  // const user = getUserById(userId)
  const user = useGetUserById(userId)
  const [cardWidth, cardHeight, cardPaddingX, cardPaddingY, border] =
    ext !== "qrcodeGroupCard" ? [250, 100, 12, 8, 0.5] : [240, 280, 0, 0, 0]

  const gridProps = {
    ref: cardRef,
    width: cardWidth,
    height: cardHeight,
    bgcolor: "cardMessageFragment.bgcolor",
    borderRadius: 4,
    border: border,
    sx: { cursor: "pointer" },
    px: cardPaddingX,
    py: cardPaddingY,
    gap: 10,
    onClick: !multipleSelectVisible && ext !== "qrcodeGroupCard" ? onClick : undefined,
  }

  if (!user) {
    dispatch(
      usersSlice.actions.upsert({
        avatar,
        id: userId,
        nickname,
        username,
      }),
    )
  }

  return (
    <Grid {...gridProps} borderColor="fileMessageFragment.borderColor">
      {ext !== "qrcodeGroupCard" ? (
        <>
          <Grid flex={1} container alignItems="center" gap={10}>
            <EntityCard
              showTitle={false}
              entity={user}
              centerGridProps={{ justifyContent: "center" }}
              whetherDisplayOnlineStatus={false}
              content={message.body.nickName}
            />
          </Grid>
          <Divider my={10} />
          <Grid typography="smaller" color="cardMessageFragment.foregroundTitle">
            {t("个人名片")}
          </Grid>
        </>
      ) : (
        <QrCodeView groupId={url} groupQrCode={avatar} />
      )}
    </Grid>
  )
}
