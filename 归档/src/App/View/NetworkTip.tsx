import { useTranslation } from "react-i18next"

import { useAppSelector } from "~/store"
import { Grid } from "~/system"
import { useTheme } from "~/theme"

import { ReactComponent as NetworkTipIcon } from "./assets/icon-netwoek-tip.svg"

export const NetworkTip = () => {
  const { t } = useTranslation()
  const { theme } = useTheme()
  const networkData = useAppSelector((state) => state.networkTip)

  if (networkData?.longStatus === "off") {
    return (
      <Grid
        bgcolor={theme.palette.mode === "dark" ? "#3F211E" : "#FCF1F1"}
        fontSize={12}
        fontWeight={400}
        color={theme.palette.mode === "dark" ? "#F93A2F" : "common.foreground"}
        width="100%"
        display="flex"
        typography="common"
        alignItems="center"
        justifyContent="center"
        height={40}
      >
        <NetworkTipIcon width={20} height={19} style={{ marginRight: "10px" }} />
        {t("当前网络不可用，需检查你的网络设置")}
      </Grid>
    )
  } else {
    return null
  }
}
