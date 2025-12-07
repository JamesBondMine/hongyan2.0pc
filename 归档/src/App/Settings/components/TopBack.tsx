import { styled } from "@mui/system"
import { ReactNode } from "react"
import { useTranslation } from "react-i18next"
import { useNavigate } from "react-router"

import { BackButton } from "~/components"
import { ReactComponent as BackIcon } from "~/components/assets/back.svg"
import { useIsMobileSize } from "~/hooks"
import { Grid } from "~/system"

type TopBackP = {
  title: string
  btnNode?: ReactNode
}

export const StyleSection = styled("section")(({ theme }) => ({
  height: "calc(100vh - 44px)",
  background: `${theme.palette.mode === "dark" ? "#1C2025" : "#FFFFFF"}`,
  color: `${theme.palette.mode === "dark" ? "#FFFFFF" : "#333333"}`,
  width: "100%",
  borderTopLeftRadius: 10,
  "@media (max-width:620px)": {
    borderTopLeftRadius: 0,
    borderTopRightRadius: 0,
  },
}))

const StyledDiv = styled(Grid)(({ theme }) => ({
  display: "flex",
  height: "52px",
  justifyContent: "flex-start",
  alignItems: "center",
  borderBottom: "1px solid #E6E6E6",
  marginBottom: "12px",
  "& svg *": { fill: theme.palette.panelControlButton.foreground },
}))

export const TopBack: React.FC<TopBackP> = ({ title, btnNode }) => {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const isMobile = useIsMobileSize()

  return (
    <StyledDiv px={isMobile ? 0 : 20} mx={isMobile ? 20 : 0}>
      <BackButton
        iconNode={<BackIcon />}
        onClick={() => navigate(-1)}
        sx={{
          marginRight: "10px",
          marginLeft: "-8px",
        }}
      />
      <Grid sx={{ flex: 1, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <Grid fontSize={16} fontWeight={900}>
          {title}
        </Grid>
        <Grid>{btnNode}</Grid>
      </Grid>
    </StyledDiv>
  )
}
