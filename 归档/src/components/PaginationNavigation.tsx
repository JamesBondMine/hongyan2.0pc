import { useCallback, useMemo } from "react"
import { useTranslation } from "react-i18next"
import { useLocation, useNavigate } from "react-router"

import { LoginMethod, RetrievePasswordMethods, SetupNetworkMethods, SignupMethods } from "~/App/Login/authConfig"
import { Box, Grid } from "~/system"
import { FadingGrid } from "~/utils"

export type AuthenticationMethod = LoginMethod | SignupMethods | RetrievePasswordMethods | SetupNetworkMethods

export type PaginationNavigationProps = {
  authenticationMethods: AuthenticationMethod[]
  spacing?: string | number
  onClickClearAccountInput?: () => void
  onClickClearPasswordInput?: () => void
}

export const PaginationNavigation: React.FC<PaginationNavigationProps> = ({
  authenticationMethods,
  spacing = 12,
  onClickClearAccountInput,
  onClickClearPasswordInput,
}) => {
  const navigate = useNavigate()
  const location = useLocation()

  const { t } = useTranslation()
  const pathname = useMemo(() => location.pathname, [location.pathname])

  // 点击登录方式文本时的回调函数
  const onSelectLoginMethod = useCallback(
    (path: string) => () => {
      if (pathname === path) return

      onClickClearAccountInput && onClickClearAccountInput()
      onClickClearPasswordInput && onClickClearPasswordInput()
      navigate(path)
    },
    [navigate, onClickClearAccountInput, onClickClearPasswordInput, pathname],
  )

  return (
    <>
      <Grid container alignItems="center" gap={spacing}>
        {/* 遍历登录方式文本数组 */}
        {authenticationMethods.map(({ method, path }: AuthenticationMethod, index: number) => {
          const isLoginViewKey = pathname === path // 当前登录方式是否为该文本对应的方式

          return (
            <FadingGrid key={index} container flexDirection="column" alignItems="center" animate={"false"}>
              {/* 登录方式文本 */}
              <Grid
                borderRadius={1.5}
                sx={{
                  cursor: isLoginViewKey ? "default" : "pointer",
                  fontSize: isLoginViewKey ? 20 : 16, // 根据是否为当前登录方式设置不同的字体大小
                  fontWeight: isLoginViewKey ? 600 : 500, // 根据是否为当前登录方式设置不同的字体粗细
                  color: isLoginViewKey ? "#4791FF" : "#666666", // 根据是否为当前登录方式设置不同的字体颜色
                }}
                onClick={onSelectLoginMethod(path)} // 点击该文本时设置登录方式 key
              >
                {t(method)}
              </Grid>
              {/* 登录方式下划线，如果当前登录方式为该文本对应的方式则显示 */}
              {isLoginViewKey && <Box width={36} height={3} bgcolor="#4791FF" />}
            </FadingGrid>
          )
        })}
      </Grid>
    </>
  )
}
