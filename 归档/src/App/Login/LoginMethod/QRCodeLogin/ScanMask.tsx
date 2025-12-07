import { t } from "i18next"

import { LoginByScanStatus } from "~/services/java/auth-sdk/WebService"
import { Grid } from "~/system"

import { ReactComponent as RefreshIcon } from "../assets/refresh_icon.svg"
import { ReactComponent as SuccessIcon } from "../assets/success_icon.svg"

const statuses = {
  [LoginByScanStatus.WAITING_SCANNING]: {
    icon: null,
    label: "",
  },
  [LoginByScanStatus.WAITING_CONFIRM]: {
    icon: <SuccessIcon />,
    label: t("扫描成功"),
  },
  [LoginByScanStatus.CONFIRM_LOGIN]: {
    icon: null,
    label: "",
  },
  [LoginByScanStatus.CANCEL_LOGIN]: {
    icon: null,
    label: "",
  },
  [LoginByScanStatus.TIMEOUT]: {
    icon: <RefreshIcon />,
    label: t("二维码已过期"),
  },
}
type ScanMaskProps = {
  status: LoginByScanStatus
}
export const ScanMask: React.FC<ScanMaskProps> = ({ status }) => {
  return (
    <Grid
      width={170}
      height={170}
      bgcolor={"#00000099"}
      sx={{ position: "absolute" }}
      justifyContent={"center"}
      alignItems={"center"}
      container
      flexDirection="column"
    >
      {statuses[status]?.icon}
      {statuses[status].label ? (
        <Grid color={"#FFF"} fontSize={12} mt={5}>
          {statuses[status].label}
        </Grid>
      ) : null}
    </Grid>
  )
}
