import React, { useEffect, useMemo, useState } from "react"
import { useTranslation } from "react-i18next"

import { Divider, EntityCard } from "~/components"
import { CardMessageType, MessageDirectionType, User } from "~/entities"
import { useGetUserById, useMultipleSelectVisible } from "~/hooks"
import { useInvokeFriendProfileDialog } from "~/hooks/useInvokeFriendProfileDialog"
import { Grid } from "~/system"
import { getOneFriendById, getOneUserById } from "~/utils"
import { OnContextMenuType } from "~/utils/types"

import QrCodeView from "../QrCodeView"

type CardMessageFragmentProps = {
  message: CardMessageType
  onContextMenu: OnContextMenuType
  direction: MessageDirectionType
}

/**
 * 名片消息最小单元
 * @constructor
 */
export const CardMessageFragment: React.FC<CardMessageFragmentProps> = ({ message, onContextMenu }) => {
  const {
    userId,
    headPicUrl: avatar,
    userName: username,
    nickName: nickname,
    ext,
    //当ext为 "qrcodeGroupCard",存放的GroupId
    url,
  } = message.body
  const { t } = useTranslation()
  const multipleSelectVisible = useMultipleSelectVisible()
  // 名片 要处理陌生人，所以，这里需要直接获取此人的相信信息
  // const [currUserInfo, setCurrUserInfo] = useState<User>()

  const { onClick, cardRef } = useInvokeFriendProfileDialog(userId)
  const userInfo = useGetUserById(userId)

  // useEffect(() => {
  //   getCurrUserInfo()
  // }, [])

  // async function getCurrUserInfo() {
  //   // const friend = getFriendById(userId)
  //   const friend = await getOneFriendById(userId)

  //   if (friend) {
  //     setCurrUserInfo(friend)

  //     return
  //   }

  //   // const user = getUserById(userId)
  //   const user = await getOneUserById(userId)

  //   if (user) {
  //     setCurrUserInfo(user)

  //     return
  //   }

  //   // const res = await fetchUser(userId)
  //   // setCurrUserInfo(res)
  // }

  const [cardWidth, cardHeight, cardPaddingX, cardPaddingY] =
    ext !== "qrcodeGroupCard" ? [250, 85, 12, 5] : [240, 260, 0, 0]

  const gridProps = {
    ref: cardRef,
    width: cardWidth,
    height: cardHeight,
    bgcolor: "cardMessageFragment.bgcolor",
    borderRadius: 4,
    sx: { cursor: "pointer" },
    onContextMenu: onContextMenu,
    px: cardPaddingX,
    py: cardPaddingY,
    gap: 10,
    onClick: multipleSelectVisible ? undefined : onClick,
  }

  // const user = {
  //   ...userInfo,
  //   id: userId,
  //   nickname,
  //   username,
  //   avatar,
  // }
  const user = useMemo(() => ({ ...userInfo, id: userId, nickname, username, avatar }), [userInfo])

  return (
    <Grid {...gridProps}>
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
