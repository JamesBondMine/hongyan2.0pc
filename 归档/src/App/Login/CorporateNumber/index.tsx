import { useToggle } from "ahooks"
import { useEffect } from "react"
import { useTranslation } from "react-i18next"
import { Outlet, useNavigate } from "react-router"
import { useLocation } from "react-router-dom"
import Storage from "store"

import { PaginationNavigation } from "~/components"
import { SwitchLang } from "~/components/SwitchLang/SwitchLang"
import { useStopPropagation } from "~/hooks"
import { Grid } from "~/system"
import { determineInputType } from "~/utils"
import { getLoginConfigDBLatest } from "~/utils/login"

import { setupNetworkMethods } from "../authConfig"

import { ReactComponent as HelpIcon } from "./assets/icon-help.svg"
import { HelpModal } from "./HelpModal"

export const SetupNetwork = () => {
  const navigate = useNavigate()

  const [showHelpModal, { setLeft: closeHelpModal, setRight: openHelpModal }] = useToggle(false)
  const { t } = useTranslation()
  // 点击帮助
  const onHelpClick = useStopPropagation(() => openHelpModal())
  const locationUrl = useLocation()

  useEffect(() => {
    // 获取芯片信息存入本地
    if (window.__ELECTRON_CONTEXT_BRIDGE__) {
      window.__ELECTRON_CONTEXT_BRIDGE__.getPlatform()
      window.__ELECTRON_CONTEXT_BRIDGE__.CPUPlatform((_event: unknown, cpu: { stdout: string }) => {
        Storage.set("CPU", cpu.stdout)
      })
    }
  }, [])

  useEffect(() => {
    if (!locationUrl.state?.doNotGetLoginNetwork) {
      setDefaultLoginNetwork()
    }
  }, [locationUrl.state?.doNotGetLoginNetwork])

  // 根据 企业号或者 ip 获取本地存储上次登陆成功的 账号
  async function setDefaultLoginNetwork() {
    try {
      const result = await getLoginConfigDBLatest()

      if (result) {
        const { loginNetwork } = result

        if (loginNetwork) {
          if (determineInputType(loginNetwork)) {
            navigate("/login/setup-network/ip-domains", { state: { loginNetwork } })
          } else {
            navigate("/login/setup-network", { state: { loginNetwork } })
          }
        }
      }
    } catch (e) {
      console.log(e)
    }
  }

  return (
    <>
      <Grid container px={48} py={40} flexGrow={1} flexDirection="column" position={"relative"}>
        <Grid position={"relative"}>
          <Grid position={"absolute"} style={{ zIndex: 10 }}>
            <SwitchLang />
          </Grid>
        </Grid>
        <Grid container width="100%" justifyContent="flex-end">
          <Grid
            container
            alignItems="center"
            gap={5}
            onClick={onHelpClick}
            sx={{
              cursor: "pointer",
            }}
          >
            <HelpIcon />
            <Grid typography="corporateNumber.help" color="corporateNumber.helpColor">
              {t("帮助")}
            </Grid>
          </Grid>
        </Grid>
        <Grid container flexDirection="column" mt={50} gap={4} mb={30}>
          <Grid typography="corporateNumber.title" color="corporateNumber.titleColor">
            {t("网络")}
          </Grid>
          <Grid typography="corporateNumber.description" color="corporateNumber.descriptionColor">
            {t("请输入您企业专属的企业号或IP/域名")}
          </Grid>
        </Grid>
        <PaginationNavigation authenticationMethods={setupNetworkMethods} spacing={35} />

        <Outlet />
      </Grid>
      {showHelpModal && <HelpModal onClose={closeHelpModal} />}
    </>
  )
}
