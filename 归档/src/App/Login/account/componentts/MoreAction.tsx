import { styled } from "@mui/system"
import { useClickAway } from "ahooks"
import { useState, useRef } from "react"
import type { ReactNode, FC, CSSProperties } from "react"
import { useTranslation } from "react-i18next"
import { useNavigate } from "react-router"

import { useStopPropagation } from "~/hooks"
import { Box } from "~/system"

interface MoreActionProps {
  loginText: string
  children: ReactNode | any
  style?: CSSProperties
  childrenStyle?: CSSProperties
  onChange?: (type: string) => void
}

const LoginTypeBox = styled("div")({
  position: "absolute",
  bottom: "120%",
  left: "50%",
  transform: "translateX(-50%)",
  background: "#fff",
  padding: "8px 0",
  boxShadow: "0px 0px 6px 0px #89898924",
  borderRadius: 4,
  color: "#333",
  fontSize: 12,
})

const LoginTypeBoxList = styled("div")({
  display: "flex",
  textWrap: "nowrap",
  whiteSpace: "nowrap",
  cursor: "pointer",
  padding: "5px 10px",
  justifyContent: "center",
  "&:hover": {
    backgroundColor: "#f5f5f5",
  },
})

export const MoreAction: FC<MoreActionProps> = ({ loginText, style, childrenStyle, onChange, children }) => {
  const { t } = useTranslation()
  const navigate = useNavigate()

  const childrenRef = useRef<HTMLDivElement>(null)
  const [show, setShow] = useState(false)

  useClickAway(() => {
    setShow(false)
  }, [childrenRef])

  const onClickShow = () => {
    setShow(true)
  }

  const onClickLoginTYpe = (type: string) => {
    setShow(false)

    if (type === "password") {
      navigate("/login/forget")
    } else if (type === "register") {
      navigate("/login/register")
    }

    onChange?.(type)
  }

  return (
    <Box position="relative" sx={style}>
      <Box onClick={useStopPropagation(onClickShow)} sx={{ cursor: "pointer", ...childrenStyle }}>
        {children}
      </Box>
      {show && (
        <LoginTypeBox ref={childrenRef}>
          {loginText && <LoginTypeBoxList onClick={() => onClickLoginTYpe("code")}>{loginText}</LoginTypeBoxList>}
          <LoginTypeBoxList onClick={() => onClickLoginTYpe("password")}>{t("忘记密码")}</LoginTypeBoxList>
          <LoginTypeBoxList onClick={() => onClickLoginTYpe("register")}>{t("注册")}</LoginTypeBoxList>
        </LoginTypeBox>
      )}
    </Box>
  )
}

export default MoreAction
