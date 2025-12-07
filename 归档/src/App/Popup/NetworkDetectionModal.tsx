import { useToggle } from "ahooks"
import { t } from "i18next"
import { useEffect, useMemo, useRef, useState } from "react"
import { Trans } from "react-i18next"

import { Modal, Button } from "~/components"
import { operateNetworkDetectionModal } from "~/StateManager/Popup/processor"
import { Grid, Box, Image } from "~/system"
import networkDetectionManager, {
  DetectionItem as DetectionItemType,
  DetectionStatus,
  DetectionSubItem,
  NetworkDetectionResult,
} from "~/utils/networkDetection"

import { ReactComponent as ArrowIcon } from "./assets/icon-arrow2.svg"
import { ReactComponent as ErrorIcon } from "./assets/icon-error.svg"
import { ReactComponent as LoadingIcon } from "./assets/icon-loading.svg"
import { ReactComponent as OkIcon } from "./assets/icon-ok.svg"
import networkDetectionError from "./assets/networkDetectionError.png"
import networkDetectionOk from "./assets/networkDetectionOk.png"
import networkDetectionPending from "./assets/networkDetectionPending.png"

// 状态相关的工具函数和常量
const STATUS_COLORS = {
  [DetectionStatus.PENDING]: "#999",
  [DetectionStatus.CHECKING]: "#4791FF",
  [DetectionStatus.SUCCESS]: "#00D971",
  [DetectionStatus.FAILED]: "#F93A2F",
} as const

const getStatusColor = (status: DetectionStatus): string => {
  return STATUS_COLORS[status] || "#999"
}

const getStatusIcon = (status: DetectionStatus) => {
  switch (status) {
    case DetectionStatus.PENDING:
      return ""
    case DetectionStatus.CHECKING:
      return (
        <Box
          sx={{
            display: "inline-flex",
            animation: "rotate 1s linear infinite",
            "@keyframes rotate": {
              from: { transform: "rotate(0deg)" },
              to: { transform: "rotate(360deg)" },
            },
          }}
        >
          <LoadingIcon color={STATUS_COLORS[DetectionStatus.CHECKING]} />
        </Box>
      )
    case DetectionStatus.SUCCESS:
      return <OkIcon color={STATUS_COLORS[DetectionStatus.SUCCESS]} />
    case DetectionStatus.FAILED:
      return <ErrorIcon color={STATUS_COLORS[DetectionStatus.FAILED]} />
    default:
      return ""
  }
}

interface NetworkDetectionModalProps {
  onCancel?: () => void
  // 是否已经登陆?
  isLogin?: boolean
}

function NetworkDetectionModal(props: NetworkDetectionModalProps) {
  const [detectionLoading, setDetectionLoading] = useState(false)
  const [detectionResult, setDetectionResult] = useState<NetworkDetectionResult | null>(null)
  const shouldStopDetectionRef = useRef(false)

  const okText = useMemo(() => {
    if (detectionLoading) {
      return t("退出检测")
    }

    if (detectionResult && detectionResult.overallProgress === 100) {
      return t("重新检测")
    }

    return t("开始检测")
  }, [detectionLoading, detectionResult])

  const modalWidth = useMemo(() => {
    if (location.pathname === "/login/network") {
      return 320
    }

    return 420
  }, [])

  const corporateNumber = useMemo(() => {
    return networkDetectionManager.getCorporateNumber()
  }, [])

  const statusText = useMemo(() => {
    if (!detectionResult || (!detectionLoading && detectionResult.overallProgress === 0)) {
      return t("准备就绪,开始检测")
    }

    // 检测进行中
    if (detectionLoading || (detectionResult.overallProgress > 0 && detectionResult.overallProgress < 100)) {
      return (
        <Trans
          i18nKey={"已检测XX"}
          values={{ progress: `${detectionResult?.overallProgress || 0}%` }}
          components={{ tagName: <span style={{ color: STATUS_COLORS[DetectionStatus.CHECKING] }} /> }}
        />
      )
    }

    // 检测完成
    if (detectionResult.overallProgress === 100) {
      const visibleItems = [
        detectionResult.networkConnection,
        detectionResult.dnsResolve,
        detectionResult.navigationLink,
        detectionResult.serverConnection,
      ].filter((item) => item.visible)

      const failedCount = visibleItems.filter((item) => item.status === DetectionStatus.FAILED).length

      if (failedCount === 0) {
        return t("检测完成,良好")
      }

      return (
        <Trans
          i18nKey={"发现N个异常"}
          values={{ number: failedCount }}
          components={{ tagName: <span style={{ color: STATUS_COLORS[DetectionStatus.FAILED] }} /> }}
        />
      )
    }

    return t("准备就绪,开始检测")
  }, [detectionResult, detectionLoading])

  const statusTitleText = useMemo(() => {
    // 开始前和检测中
    if (!detectionResult || detectionLoading || detectionResult.overallProgress < 100) {
      return t("网络检测")
    }

    // 检测结束后，检查所有可见模块是否全部成功
    const visibleItems = [
      detectionResult.networkConnection,
      detectionResult.dnsResolve,
      detectionResult.navigationLink,
      detectionResult.serverConnection,
    ].filter((item) => item.visible)

    const allSuccess = visibleItems.every((item) => item.status === DetectionStatus.SUCCESS)

    return allSuccess ? t("网络状态正常") : t("网络状态异常")
  }, [detectionResult, detectionLoading])

  const statusImage = useMemo(() => {
    // 待检测 或 检测中：使用 pending 图片
    if (!detectionResult || detectionLoading || detectionResult.overallProgress < 100) {
      return networkDetectionPending
    }

    // 检测完成后，检查所有可见模块是否全部成功
    const visibleItems = [
      detectionResult.networkConnection,
      detectionResult.dnsResolve,
      detectionResult.navigationLink,
      detectionResult.serverConnection,
    ].filter((item) => item.visible)

    const allSuccess = visibleItems.every((item) => item.status === DetectionStatus.SUCCESS)

    // 全部成功：使用 ok 图片，有异常：使用 error 图片
    return allSuccess ? networkDetectionOk : networkDetectionError
  }, [detectionResult, detectionLoading])

  useEffect(() => {
    // 开始初始化 检测模块
    networkDetectionManager.init(!!props.isLogin)

    // 设置进度回调
    networkDetectionManager.setOnProgressCallback((result) => {
      setDetectionResult({ ...result })
    })

    // 获取初始化结果数据
    const initialResult = networkDetectionManager.getDetectionResult()
    setDetectionResult({ ...initialResult })
  }, [])

  function onCancel() {
    operateNetworkDetectionModal(false)
    props.onCancel?.()
  }

  async function startDetection() {
    if (detectionLoading) {
      // 如果正在检测中，则退出检测
      console.log("==> 用户退出检测")
      shouldStopDetectionRef.current = true

      return
    }

    // 重置退出标志
    shouldStopDetectionRef.current = false
    setDetectionLoading(true)

    try {
      console.log("==> 开始网络检测")
      // await networkDetectionManager.startDetection()

      // 重置检测结果
      networkDetectionManager.resetDetectionResult()

      const totalSteps = corporateNumber ? 4 : 3

      // 第一步：检测网络链接
      console.log(`==> 步骤 1/${totalSteps}: 检测网络链接`)
      await networkDetectionManager.checkNetworkConnection()

      if (shouldStopDetectionRef.current) {
        console.log("==> 检测被用户中断")

        return
      }

      // 第二步：检测域名解析
      console.log(`==> 步骤 2/${totalSteps}: 检测域名解析`)
      await networkDetectionManager.checkDNSResolve()

      if (shouldStopDetectionRef.current) {
        console.log("==> 检测被用户中断")

        return
      }

      // 第三步：检测导航链接
      console.log(`==> 步骤 3/${totalSteps}: 检测导航链接`)
      await networkDetectionManager.checkNavigationLink()

      if (shouldStopDetectionRef.current) {
        console.log("==> 检测被用户中断")

        return
      }

      // 第四步：检测服务器链接（仅在有企业号时执行）
      console.log(`==> 步骤 4/${totalSteps}: 检测服务器链接`)
      await networkDetectionManager.checkServerConnection()

      if (shouldStopDetectionRef.current) {
        console.log("==> 检测被用户中断")

        return
      }

      console.log("==> 网络检测全部完成")
    } catch (error) {
      console.error("网络检测异常:", error)
    } finally {
      setDetectionLoading(false)
      shouldStopDetectionRef.current = false
    }
  }

  return (
    <Modal
      placementX="CENTER"
      placementY="MIDDLE"
      style={{
        left: "50%",
        top: "50%",
        width: modalWidth,
        maxWidth: "90%",
        overflowY: "hidden",
      }}
      zIndex={300}
      stopPropagation={false}
    >
      <Box my={20} mx={0} sx={{ display: "flex", flexDirection: "column", height: "450px" }}>
        <Box component={"h1"} textAlign={"center"} my={0} color={"#333"} sx={{ fontSize: "16px", lineHeight: "22px" }}>
          {t("网络检测")}
        </Box>
        <Box sx={{ width: "100%", color: "#999", mt: 24, flex: 1, overflowY: "auto" }}>
          <Box sx={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
            <Image src={statusImage} width={72} height={72} alt="networkDetection" />
            <Box mt={12} color={"#333"} fontSize={"16px"} textAlign={"center"} px={20} fontWeight={500}>
              {statusTitleText}
            </Box>
            <Box mt={6} mb={8} color={"#666"} fontSize={"14px"} textAlign={"center"} px={20}>
              {statusText}
            </Box>
            {corporateNumber && (
              <Box
                mt={4}
                color={"#4791FF"}
                fontSize={"12px"}
                px={12}
                sx={{
                  borderRadius: "16px",
                  border: "1px solid #4791FF33",
                  lineHeight: "24px",
                  backgroundColor: "#4791FF1A",
                }}
              >
                {t("企业号XX", { corporateNumber })}
              </Box>
            )}
          </Box>
          <Box mt={16} px={8}>
            {detectionResult && (
              <>
                <DetectionItem data={detectionResult.networkConnection} />
                <DetectionItem data={detectionResult.dnsResolve} />
                <DetectionItem data={detectionResult.navigationLink} />
                <DetectionItem data={detectionResult.serverConnection} />
              </>
            )}
          </Box>
        </Box>
        <Grid container justifyContent="center" mx={12} mt={24}>
          <Button sx={{ width: "122px", height: "36px", marginRight: "20px" }} color="SECONDARY" onClick={onCancel}>
            {t("取消")}
          </Button>
          <Button sx={{ width: "122px", height: "36px" }} color="PRIMARY" onClick={startDetection}>
            {okText}
          </Button>
        </Grid>
      </Box>
    </Modal>
  )
}

export default NetworkDetectionModal

interface DetectionItemProps {
  data: DetectionItemType
}

function DetectionItem(props: DetectionItemProps) {
  const { data } = props
  const [isOpen, { toggle }] = useToggle(false)

  if (!data.visible) {
    return null
  }

  const statusColor = getStatusColor(data.status)
  const hasSubItems = data.subItems && data.subItems.length > 0

  return (
    <Box py={8} sx={{ borderBottom: "1px solid #F5F5F5" }}>
      <Box
        sx={{
          display: "flex",
          justifyContent: "space-between",
          cursor: hasSubItems ? "pointer" : "default",
          alignItems: "center",
        }}
        px={12}
        onClick={hasSubItems ? toggle : undefined}
      >
        <Box color={"#333"} fontSize={"14px"} fontWeight={500}>
          {data.name}
        </Box>
        <Box sx={{ display: "flex", alignItems: "center", gap: "8px" }} color={statusColor} fontSize={"12px"}>
          <Box width={"16px"} height={"16px"}>
            {getStatusIcon(data.status)}
          </Box>
          {data.status === DetectionStatus.PENDING && <Box>{t("待检测")}</Box>}
          {hasSubItems && (
            <Box
              sx={{
                transform: isOpen ? "rotate(0deg)" : "rotate(-90deg)",
                transition: "transform 0.2s",
                fontSize: "12px",
              }}
            >
              <ArrowIcon color={"#C5C5C5"} />
            </Box>
          )}
        </Box>
      </Box>

      {/* 子项列表 */}
      {hasSubItems && (
        <Box px={12} hidden={!isOpen} mt={8}>
          {data.subItems!.map((subItem, index) => (
            <DetectionSubItemComponent key={index} data={subItem} />
          ))}
        </Box>
      )}
    </Box>
  )
}

interface DetectionSubItemComponentProps {
  data: DetectionSubItem
}

function DetectionSubItemComponent(props: DetectionSubItemComponentProps) {
  const { data } = props

  return (
    <Box mb={8}>
      <Box
        sx={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
        }}
        lineHeight={"18px"}
        fontSize={"12px"}
        color={getStatusColor(data.status)}
      >
        <Box flex={1}>{data.message}</Box>
      </Box>
    </Box>
  )
}
