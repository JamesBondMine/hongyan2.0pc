import { useEffect, useMemo } from "react"
import { useTranslation } from "react-i18next"
import { useNavigate } from "react-router"
import Storage from "store"

import { SingleLineEllipsisGrid } from "~/components"
import { OssStorage } from "~/constant"
import { EUsernameType } from "~/services/api"
import { Box, Grid, Image } from "~/system"
import { determineInputType, makeFileUrl } from "~/utils"
import { getLoginConfigDBByLoginNetwork } from "~/utils/login"

/**
 * 应用 Logo
 *
 * @returns 应用 Logo 节点
 */
export const Logo = () => {
  const navigate = useNavigate()
  const onReplacement = () => {
    Storage.remove(OssStorage.CORPORATE_NUMBER)
    navigate("/login/setup-network", { state: { loginNetwork: "", doNotGetLoginNetwork: true } })
  }
  const { t } = useTranslation()
  const initAppData = useMemo(
    () => (Storage.get(OssStorage.HTTP_NETWORK) ? Storage.get(OssStorage.HTTP_NETWORK).data : null),
    [],
  )

  const serviceId = useMemo(() => Storage.get(OssStorage.CORPORATE_NUMBER), [])

  useEffect(() => {
    setDefaultAccount(serviceId)
  }, [serviceId])

  // 根据 企业号或者 ip 获取本地存储上次登陆成功的 账号
  async function setDefaultAccount(serviceId: string) {
    try {
      const result: any = await getLoginConfigDBByLoginNetwork(serviceId)

      if (result?.length > 0) {
        const { loginAccount, loginType } = result[0]

        if (loginType === EUsernameType.EMAIL) {
          navigate("/login/email")
          Storage.set("SIGNUP_EMAIL", loginAccount)
        } else if (loginType === EUsernameType.PHONE) {
          navigate("/login")
          Storage.set("SIGNUP_PHONE", loginAccount)
        } else if (loginType === EUsernameType.ACCOUNT) {
          navigate("/login/account")
          Storage.set("SIGNUP_ACCOUNT", loginAccount)
        }
      }
    } catch (e) {
      console.log(e)
    }
  }

  // TODO: 后期可能要改回来，先不要动
  // 获取服务器 ID
  // const serviceId = useMemo(
  //   () => (isElectronEnvironment ? Storage.get(OssStorage.CORPORATE_NUMBER) : location.host),
  //   [],
  // )

  // const systemConfig = useSystemConfig()
  // useMount(() => !isElectronEnvironment && systemConfig(location.host))

  return (
    <Grid container flexDirection="column" textAlign="center" pb={0}>
      <Grid>
        <Image width={100} height={100} src={makeFileUrl(initAppData?.projectLogo)} />
        <Grid fontSize={24} fontWeight={600} color="#333333">
          {initAppData?.projectName}
        </Grid>
      </Grid>
      <Grid
        container
        justifyContent="flex-start"
        flexWrap="nowrap"
        border={1}
        borderRadius={14}
        borderColor="#EAEAEA"
        alignItems="center"
        bgcolor="#F6F8FA"
        gap={8}
        mt={16}
        px={17}
        py={17}
      >
        <Box width={4} height="100%" bgcolor="primary.main" borderRadius={9} />
        <Grid container flexGrow={1} justifyContent="space-between" alignItems="center">
          <Grid container alignItems="center">
            {/* TODO: 后面可改为通过上级路由传参 */}
            <Grid fontSize={20} fontWeight={400} color="#000000">
              {determineInputType(serviceId) ? t("IP/域名") : t("企业号")}:&nbsp;
            </Grid>
            <SingleLineEllipsisGrid fontSize={20} fontWeight={500} width={150} color="#333333">
              {serviceId}
            </SingleLineEllipsisGrid>
          </Grid>

          {/*
            TODO: 后期可能要改回来，先不要动
           */}
          {/* {isElectronEnvironment && ( */}
          <Grid
            container
            fontSize={15}
            color="primary.main"
            alignItems="center"
            sx={{ cursor: "pointer" }}
            onClick={onReplacement}
          >
            {t("更换")} {">"}
          </Grid>
          {/* )} */}
        </Grid>
      </Grid>
    </Grid>
  )
}
