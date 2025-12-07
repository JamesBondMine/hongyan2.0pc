import html2canvas from "html2canvas"
import { QRCodeSVG } from "qrcode.react"
import React, { useMemo, useRef } from "react"
import { useTranslation } from "react-i18next"

import { Button, EntityAvatar } from "~/components"
import { useGetGroupById, useUpdateGroupQrCodeMessage } from "~/hooks"
import { useUpdateShareGroupQrCodeModalVisible } from "~/hooks/globalModals/actionDispatchers"
import { Grid, Box, PopupAnchor } from "~/system"
import { EntityId, loadImageInfo } from "~/utils"
import { downloadFile } from "~/utils/downloadFile"

import QrcodeGroupTitleBackgroundImage from "./assets/image-qrcode-group-title-background.png"

/**
 * 群二维码分享界面属性
 */
export type QrCodeViewProps = {
  // 群聊ID
  groupId: string
  //二维码
  groupQrCode: string
  // 二维码过期时间
  groupQrCodeExpireTime?: number
  setQrcodeAnchor?: React.Dispatch<React.SetStateAction<PopupAnchor | null>>
}

/**
 * 群二维码分享界面
 *
 * @param props 群二维码分享界面属性
 * @returns 群二维码分享界面
 */
const QrCodeView: React.FC<QrCodeViewProps> = ({ groupId, groupQrCode, groupQrCodeExpireTime, setQrcodeAnchor }) => {
  const { t } = useTranslation()
  const componentRef = useRef(null)
  // const flashToast = useFlashToast()

  const updateShareGroupQrCodeModalVisible = useUpdateShareGroupQrCodeModalVisible()
  const updateGroupQrCodeMessage = useUpdateGroupQrCodeMessage()

  const group = useGetGroupById(groupId as EntityId)

  const expireTime = useMemo(() => {
    if (groupQrCodeExpireTime) {
      const date = new Date(groupQrCodeExpireTime)

      const month = date.getMonth() + 1 // 月份从0开始，所以加1
      const day = date.getDate()

      return {
        month: month,
        day: day,
      }
    }

    return undefined
  }, [groupQrCodeExpireTime])

  const onHandleQrCode = async (type: "share" | "download") => {
    if (!componentRef.current) return

    const canvas = await html2canvas(componentRef.current, { useCORS: true })
    canvas.toBlob(async (blob) => {
      if (blob) {
        setQrcodeAnchor?.(null)

        if (type === "download") {
          downloadFile(URL.createObjectURL(blob), t("群二维码"), true)
        }

        if (type === "share") {
          const file = new File([blob], `${t("群二维码")}.png`, { type: blob.type })
          const imgInfo = await loadImageInfo(file)
          updateShareGroupQrCodeModalVisible(true)

          updateGroupQrCodeMessage({
            file: file,
            isMediaFile: true,
            enqueue: true,
            imgInfo,
          })
        }
      }
    })
  }

  return (
    <Grid>
      <Grid ref={componentRef} container flexDirection="column" flexWrap="nowrap" alignItems="center" minWidth={240}>
        <Grid
          container
          width="100%"
          px={18}
          py={12}
          sx={{
            backgroundImage: `url(${QrcodeGroupTitleBackgroundImage})`,
            backgroundSize: "100% 100%",
            backgroundPosition: "center center",
            backgroundRepeat: "no-repeat",
          }}
        >
          <Grid
            container
            flexWrap="nowrap"
            alignItems="center"
            gap={10}
            width="100%"
            color="common.foreground"
            typography="common"
          >
            <EntityAvatar flexShrink={0} entity={group} size={40} />

            <Grid
              width="100%"
              overflow="hidden"
              whiteSpace="nowrap"
              textOverflow="ellipsis"
              title={group?.name}
              color="white"
            >
              {group?.name}
            </Grid>
          </Grid>
        </Grid>

        <Grid width="100%" px={20} pt={20} style={{ textAlign: "center" }}>
          {groupQrCode && (
            <QRCodeSVG
              style={{
                padding: "1px",
                aspectRatio: 1,
                background: "#fff",
              }}
              value={groupQrCode}
            />
          )}
        </Grid>

        {expireTime && (
          <Box pt={6} pb={20} px={24} fontSize={12} color="common.subForeground" textAlign={"center"}>
            {t("群二维码超时提示", { month: expireTime.month, day: expireTime.day })}
          </Box>
        )}
      </Grid>
      <Grid container justifyContent="center" alignItems="center" gap={30} pb={20}>
        <Button color="SECONDARY" onClick={() => onHandleQrCode("share")}>
          {t("分享")}
        </Button>
        <Button color="PRIMARY" onClick={() => onHandleQrCode("download")}>
          {t("保存相册")}
        </Button>
      </Grid>
    </Grid>
  )
}
export default QrCodeView
