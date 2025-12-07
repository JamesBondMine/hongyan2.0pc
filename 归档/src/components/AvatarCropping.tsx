import { useCallback, useRef, useState } from "react"
import AvatarEditor from "react-avatar-editor"
import { useTranslation } from "react-i18next"

import { useCompressImage } from "~/hooks"
import { Button, Grid } from "~/system"
import { getFileFromBase64 } from "~/utils"

import { ReactComponent as CloseIcon } from "./assets/icon-close1.svg"
import { ReactComponent as FangdaIcon } from "./assets/icon-fangdajing.svg"
import { ReactComponent as SuoxiaoIcon } from "./assets/icon-suoxiao.svg"

interface AvatarProps {
  file: File
  onUpdateAvatar?: (avatar: File) => void
  onClose: () => void
}
export const AvatarCropping = (props: AvatarProps) => {
  const { t } = useTranslation()

  const { file } = props
  // 控制缩放
  const [scale, setScale] = useState(1)
  // 获取AvatarEditor节点
  const editor = useRef<AvatarEditor | null>(null)
  const compressImage = useCompressImage()
  const toggleVisibility = async () => {
    //将base64格式文件编译成file文件并调用上传接口
    if (editor.current) {
      const canvas = editor.current.getImageScaledToCanvas()
      const base64Image = await compressImage(canvas, 0.8)
      const fileImage = getFileFromBase64(base64Image)
      // 上传头像加密
      // const passwordImageFile = await imageEncipher(fileImage)

      if (props.onUpdateAvatar) {
        props.onUpdateAvatar(fileImage)
        handleClose()
      } else {
        console.error("接口未定义")
      }
    }
  }
  //弹框隐藏
  const handleClose = useCallback(() => {
    ;(event as Event)?.stopPropagation?.()
    props.onClose()
  }, [])

  return (
    <Grid>
      <Grid
        style={{
          position: "fixed",
          left: "50%",
          top: "50%",
          width: "360px",
          height: "382px",
          maxWidth: "90%",
          background: "#fff",
          borderRadius: "8px",
          transform: "translate(-50%, -50%)",
          boxShadow: "0px 0px 6px 0px #89898924",
        }}
      >
        <Grid
          style={{
            display: "flex",
            justifyContent: "space-between",
            width: "90%",
            height: "50px",
            lineHeight: "50px",
            marginLeft: "5%",
          }}
        >
          <Grid style={{ color: "black", fontWeight: "900" }}> {t("修改头像")}</Grid>
          <Grid onClick={handleClose}>
            <CloseIcon />
          </Grid>
        </Grid>
        <Grid
          style={{
            width: "100%",
            height: "200px",
            textAlign: "center",
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
          }}
        >
          <AvatarEditor
            ref={editor}
            image={file}
            width={180}
            height={180}
            color={[255, 255, 255, 1]} // RGBA
            scale={scale}
            borderRadius={180}
            rotate={0}
            border={0}
            style={{ backgroundColor: "#fff", borderRadius: "50%", border: "solid 1px black" }}
          />
        </Grid>
        <Grid
          style={{
            width: "100%",
            height: "40px",
            textAlign: "center",
            lineHeight: "40px",
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
          }}
        >
          <Grid
            style={{
              width: "128px",
              height: "34px",
              border: "solid 1px #E6E6E6",
              borderRadius: "15px",
              display: "flex",
              justifyContent: "space-evenly",
              color: "#E6E6E6",
              marginTop: "20px",
              lineHeight: "34px",
            }}
          >
            <Grid style={{ marginTop: "5px" }} onClick={() => setScale(scale * 1.1)}>
              <FangdaIcon />
            </Grid>
            |
            <Grid style={{ marginTop: "5px" }} onClick={() => setScale(scale / 1.1)}>
              <SuoxiaoIcon />
            </Grid>
          </Grid>
        </Grid>
        <Grid
          style={{
            width: "100%",
            height: "16px",
            marginTop: "40px",
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
          }}
        >
          <Grid
            style={{
              width: "170px",
              display: "flex",
              height: "38px",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <Button
              sx={{ width: "72px", height: "28px", bgcolor: "#F4F5F6", borderRadius: "4px" }}
              onClick={handleClose}
            >
              {t("取消")}
            </Button>
            <Button
              sx={{ width: "72px", height: "28px", bgcolor: "#4791FF", borderRadius: "4px", color: "#ffffff" }}
              onClick={toggleVisibility}
            >
              {t("保存")}
            </Button>
          </Grid>
        </Grid>
      </Grid>
    </Grid>
  )
}
