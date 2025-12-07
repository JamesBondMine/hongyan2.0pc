import { useTranslation } from "react-i18next"

import { Modal } from "~/components"
import { useGeometry } from "~/hooks"
import { bizClient } from "~/services/java/clients"
import { EmojiRemoveProps, popupModule, setRemoveEmojiModal } from "~/StateManager"
import { Grid } from "~/system"

export const RemoveEmojiModal = (props: { data: EmojiRemoveProps }) => {
  const { data } = props
  const { t } = useTranslation()
  const geometry = useGeometry(document.querySelector("body"))

  if (!geometry || (data && Object().hasOwnProperty.call(data, "isSuccessDelete"))) {
    return null
  }

  const unDelete = () => {
    popupModule.dispatch(setRemoveEmojiModal(undefined))
  }
  const onDelete = async () => {
    try {
      await bizClient.stickersCollect.DeleteFavoiteEmojiRequest({
        ...data,
      })
      popupModule.dispatch(setRemoveEmojiModal({ ...data, isSuccessDelete: true }))
    } catch (e) {
      console.error(e)
    }
  }

  return (
    <Modal
      className="zero-confirmation-modal"
      anchorX={geometry.center}
      anchorY={geometry.middle}
      placementX="CENTER"
      placementY="MIDDLE"
      zIndex={300}
      width={320}
      height={150}
      pt={20}
      boxSizing="border-box"
      style={{ transform: "translateX(-50%) translateY(-50%) translateY(-10vh)", zIndex: 300 }}
    >
      <Grid container color="confirmationModal.foregroundContent" mb={20} px={20}>
        {t("提示")}
      </Grid>
      <Grid container color="confirmationModal.foregroundContent" mb={20} px={20}>
        {t("删除此表情")}?
      </Grid>
      <Grid container justifyContent="center">
        <Grid
          onClick={unDelete}
          px={20}
          borderRadius={5}
          color="#3E4373"
          bgcolor="#F6F6F9"
          height={28}
          sx={{ textAlign: "center", lineHeight: "28px", cursor: "pointer" }}
        >
          {t("取消")}
        </Grid>
        <Grid
          onClick={onDelete}
          px={20}
          borderRadius={5}
          color="#F93A2F"
          marginLeft={20}
          bgcolor="#F6F6F9"
          sx={{ textAlign: "center", lineHeight: "28px", cursor: "pointer" }}
        >
          {t("删除")}
        </Grid>
      </Grid>
    </Modal>
  )
}
