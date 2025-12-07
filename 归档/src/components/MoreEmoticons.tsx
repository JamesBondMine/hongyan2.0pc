import { useEffect, useState } from "react"
import { useTranslation } from "react-i18next"
import { useDispatch, useSelector } from "react-redux"

import { Modal } from "~/components"
import { EmojiDetailComponent } from "~/components/StickersEmojiContainer/EmojiDetail"
import { EmojiShop } from "~/components/StickersEmojiContainer/EmojiShop"
import { useGeometry } from "~/hooks"
import { bizClient } from "~/services/java/clients"
import { session } from "~/session"
import { MoreEmoji, popupModule, setEmojiModel } from "~/StateManager"
import { selectEmoDetail, setEmojiDetail } from "~/store/EmojiSlice"
import { Grid } from "~/system"

import { ReactComponent as BackIcon } from "./assets/icon-back.svg"
import { ReactComponent as CloseIcon } from "./assets/icon-close1.svg"
import { FeatureEmotions } from "./FeaturedEmoticons"
type props = { data: MoreEmoji }
export const MoreEmoticons = (prop: props) => {
  const { data } = prop
  const dispatch = useDispatch()
  const emoDetail = useSelector(selectEmoDetail) //从消息列表获取的数据
  const [isActiceEmo, setIsActiveEmo] = useState(true) //高亮
  const geometry = useGeometry(document.querySelector("body"))
  const [showmodel, setShowModel] = useState(true) //控制是否显示详情页
  const { t } = useTranslation()
  const [backIconType, setBackIconType] = useState(false)
  const getEmojiList = async (id: number) => {
    return await bizClient.stickersSet.getgetInfo(session.userId, id)
  }
  useEffect(() => {
    if (data.isMoreEmoji) {
      setShowModel(true)
    } else {
      setShowModel(false)
    }
  }, [data.isMoreEmoji]) // 依赖项应该是 id 而不是 emojiDetail

  if (!geometry) {
    return null
  }

  //tab切换
  const showActive = (e: any) => {
    if (e.target.className === "a1") {
      setIsActiveEmo(true)
    } else {
      setIsActiveEmo(false)
    }
  }
  // 控制表情商城弹框的隐藏
  const onUnUpdate = () => {
    popupModule.dispatch(setEmojiModel(undefined))
  }

  const onBack = () => {
    setBackIconType(false)
    setShowModel(true)
  }
  const updeteModel = () => {
    setShowModel(!showmodel)
  }
  // 表情包传递过来的点击事件
  const handleRightbtnFn = async (id: number) => {
    setShowModel(false)
    setBackIconType(true)
    try {
      const result = await getEmojiList(id)
      dispatch(setEmojiDetail(result))
    } catch (error) {
      flashTost((error as Error).message)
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
      boxSizing="border-box"
      style={{
        transform: "translateX(-50%) translateY(-50%)",
        zIndex: 300,
        backgroundColor: "rgba(0, 0, 0, 0)",
      }}
      width={424}
      maxWidth={"90%"}
    >
      <Grid container bgcolor="#fff">
        <Grid
          width="100%"
          height="36px"
          display="flex"
          borderRadius={5}
          justifyContent={"space-between"}
          alignItems={"center"}
        >
          <Grid
            width="100%"
            height="36px"
            display="flex"
            borderRadius={5}
            alignItems={"center"}
            style={{ marginLeft: "17px" }}
          >
            {backIconType && <BackIcon onClick={onBack} />}
            <span style={{ fontSize: "16px", fontWeight: "400", color: "#000" }}>{t("表情商城")}</span>
          </Grid>
          <CloseIcon style={{ marginRight: "15px" }} onClick={onUnUpdate} />
        </Grid>

        {showmodel ? (
          <>
            <div
              style={{
                width: "100%",
                height: "50px",
                borderBottom: "solid 1px #EDEDEE",
                display: "flex",
                justifyContent: "space-around",
                alignItems: "center",
              }}
              onClick={showActive}
            >
              <div
                className="a1"
                style={{
                  color: "#000",
                  height: "48px",
                  fontSize: "14px",
                  lineHeight: "48px",
                  borderBottom: isActiceEmo ? "solid 1px #4791FF" : "",
                  zIndex: "999",
                  textAlign: "center",
                }}
              >
                {t("表情包")}
              </div>
              <div
                className="a2"
                style={{
                  color: "#000",
                  height: "48px",
                  fontSize: "14px",
                  lineHeight: "48px",
                  borderBottom: !isActiceEmo ? "solid 1px #4791FF" : "",
                  zIndex: "999",
                  textAlign: "center",
                }}
              >
                {t("精选表情")}
              </div>
            </div>
            {isActiceEmo ? <EmojiShop data={data} handleRightbtnFn={handleRightbtnFn} /> : <FeatureEmotions />}
          </>
        ) : (
          <>
            <EmojiDetailComponent
              updeteModel={updeteModel}
              emojiDetail={emoDetail}
              mesDetail={emoDetail.mesDetail}
              onUnUpdate={onUnUpdate}
            />
          </>
        )}
      </Grid>

      {/*<Grid container color="confirmationModal.foregroundContent" justifyContent="center" mb={18} gap={20} />*/}
    </Modal>
  )
}
function flashTost(message: string) {
  throw new Error("Function not implemented.")
}
