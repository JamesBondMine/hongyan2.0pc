import { useEffect } from "react"
import { useNavigate, useOutlet } from "react-router"
import Storage from "store"

import { Popup } from "~/App/Popup"
import { OssStorage } from "~/constant"
import { session } from "~/session"
import { Grid, Image } from "~/system"
import { inElectron } from "~/utils"

import loginImage from "./assets/image-login.svg"
import { Toasts } from "./Toasts"

/**
 * 登录/注册页
 *
 * @returns 登录/注册页表单
 */
export const Login = () => {
  const navigate = useNavigate()

  useEffect(() => {
    const CORPORATE_NUMBER = Storage.get(OssStorage.CORPORATE_NUMBER)

    if (window.__ELECTRON_CONTEXT_DB_BRIDGE__) {
      window.__ELECTRON_CONTEXT_DB_BRIDGE__.openLoginAndUserConfigDB()
    }

    if (session.token) return navigate("/")

    if (!CORPORATE_NUMBER) return navigate("/login/setup-network")

    navigate("/login")
    // TODO: 暂时注释，后面可能该回去
    // if (!session.token && isElectronEnvironment && !CORPORATE_NUMBER) return navigate("/login/setup-network")
  }, [])

  const outlet = useOutlet()

  return (
    <>
      {/* 外层容器子元素垂直水平居中 */}
      <Grid container alignItems="center" justifyContent="center" bgcolor="white">
        <Grid
          position="fixed"
          top={0}
          left={0}
          right={0}
          p={20}
          data-webkit-app-region-drag={true}
          sx={
            inElectron
              ? {
                  marginLeft:
                    "calc(var(--traffic-light-padding) * 2 + var(--traffic-light-gap) * 2 + var(--traffic-light-size) * 3)",
                }
              : undefined
          }
        />
        {/* 内层容器子元素垂直居中 */}
        <Grid container alignItems="center" columnGap="5vw" flexWrap="nowrap">
          {/* 左边欢迎图片 */}
          <Image
            src={loginImage}
            sx={{
              width: "37.5vw",
              maxWidth: 540,
              aspectRatio: "1",
            }}
          />

          {/* 右边带阴影的容器 */}
          <Grid
            container
            flexShrink={0}
            sx={{
              width: 500,
              height: 600,
              borderRadius: 10,
              boxShadow: "0px 0px 20px rgba(71, 255, 78, 0.05), 0px 0px 40px rgba(71, 145, 255, 0.07)",
            }}
          >
            {outlet}
          </Grid>
        </Grid>
      </Grid>

      <Toasts />
      {/* 弹窗 */}
      <Popup />
    </>
  )
}
