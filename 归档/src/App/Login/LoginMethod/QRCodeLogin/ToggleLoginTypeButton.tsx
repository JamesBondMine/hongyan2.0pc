import { Grid } from "~/system"

import { ReactComponent as HideIcon } from "../../assets/hide_reacangle.svg"
import { ReactComponent as PCIcon } from "../../assets/pc_icon.svg"
import { ReactComponent as QRIcon } from "../../assets/qrcode_icon.svg"

type ToggleLoginTypeButtonProps = {
  isQrLogin?: boolean
  handleClick: (flag: boolean) => void
}
export const ToggleLoginTypeButton: React.FC<ToggleLoginTypeButtonProps> = ({ isQrLogin = false, handleClick }) => {
  return (
    <Grid
      width={66}
      height={66}
      bgcolor={"#FFF"}
      sx={{
        right: 10,
        top: 10,
        position: "absolute",
        cursor: "pointer",
      }}
      onClick={() => handleClick(!isQrLogin)}
    >
      <Grid sx={{ position: "relative" }}>
        <Grid sx={{ position: "absolute", zIndex: 2 }}>
          <HideIcon />
        </Grid>
        <Grid sx={{ position: "absolute", zIndex: 1, right: 6, top: 6 }}>{isQrLogin ? <PCIcon /> : <QRIcon />}</Grid>
      </Grid>
    </Grid>
  )
}
