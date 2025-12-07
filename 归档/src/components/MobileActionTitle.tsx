import { styled } from "@mui/system"
import { CSSProperties, ReactNode } from "react"
import { useSelector } from "react-redux"
import { useNavigate } from "react-router"

import { ReactComponent as BackIcon } from "~/components/assets/back.svg"
import { RootState } from "~/store"
import { Grid } from "~/system"

interface MobileActionTitleProps {
  title?: string | ReactNode
  onBack?: (event?: React.MouseEvent<SVGSVGElement, MouseEvent>) => void // 点击返回按钮回调 最优先
  backTo?: string // 点击返回按钮跳转url 次优先
  delta?: number // 点击返回按钮返回层数 次次优先
  children?: ReactNode
  style?: CSSProperties
  isShowBack?: boolean | undefined // 是否一直显示返回按钮，不根据宽度自适应显示
}
export const MobileActionTitle = (props: MobileActionTitleProps) => {
  const { title, children, onBack, backTo, delta, isShowBack, style } = props
  const navigate = useNavigate()
  const { isPlatformMobile } = useSelector((state: RootState) => state.app)

  return (
    <TitleWrapper color="common.foreground" sx={style}>
      <Grid display="flex">
        {(isPlatformMobile || isShowBack) && (
          <BackIcon
            className="backicon"
            style={{ width: 16, marginRight: 10, cursor: "pointer" }}
            onClick={(event) => {
              if (onBack) {
                onBack(event)
              } else if (backTo) {
                navigate(backTo, { replace: true })
              } else {
                navigate(delta || -1)
              }
            }}
          />
        )}
        <Grid color="common.foreground" sx={{ fontSize: 16, fontWeight: 500 }}>
          {title}
        </Grid>
      </Grid>
      {children}
    </TitleWrapper>
  )
}

const TitleWrapper = styled(Grid)(({ theme }) => ({
  position: "relative",
  height: 56,
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  margin: "0 10px",
  background: `${theme.palette.mode === "dark" ? "#1C2025" : "#FFFFFF"}`,
  "&::before": {
    content: '""',
    position: "absolute",
    bottom: 1,
    height: 1,
    width: "100%",
    backgroundColor: "#E6E6E6",
  },
  "& .backicon svg *": { fill: theme.palette.panelControlButton.foreground },
}))
