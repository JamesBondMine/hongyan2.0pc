import { useTranslation } from "react-i18next"
import { useNavigate } from "react-router"

import { getOssConfigRequestResult } from "~/services/java/ossRacing"
import { Box } from "~/system"

import { ReactComponent as ArrowLeft } from "../assets/arrow-left.svg"

export default () => {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const ossConfigRequestResult = getOssConfigRequestResult()

  const goBack = () => {
    sessionStorage.setItem("autoComplete", "off")
    navigate(-1)
  }

  return (
    <Box sx={{ width: "100vw", height: "100vh", boxSizing: "border-box" }}>
      <Box data-webkit-app-region-drag={true} height={17} />
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          height: 46,
          position: "relative",
          marginBottom: 10,
          marginTop: 20,
        }}
      >
        <Box
          sx={{ position: "absolute", top: "50%", left: 19, transform: "translateY(-50%)", fontSize: 0 }}
          onClick={goBack}
        >
          <ArrowLeft />
        </Box>
        <Box sx={{ color: "#333", fontWeight: 500, fontSize: 18 }}>{t("异常详情")}</Box>
      </Box>
      <Box style={{ height: "calc(100vh - 100px)", overflowY: "auto" }}>
        {ossConfigRequestResult.map((item, index) => (
          <Box key={index} sx={{ padding: "0 16px 18px 19px" }}>
            <Box
              sx={{
                display: "flex",
                alignItems: "center",
                marginBottom: 6,
              }}
            >
              <Box flex={1} sx={{ color: "#333333", fontSize: 16, overflow: "hidden" }}>
                <Box width="100%" className="ellipsis" title={item.url}>
                  <Box component="span" pr={8}>
                    {index + 1}
                  </Box>
                  {item.type === "oss" ? "" : `(${item.type})`}
                  {item.url}
                </Box>
              </Box>
              <Box sx={{ color: item.isSuccess ? "#00D971" : "#F93A2F", fontSize: 14, marginLeft: 10 }}>
                {item.status}
              </Box>
            </Box>
            <Box sx={{ paddingLeft: 15, color: "#666", fontSize: 12 }}>
              <Box mb={3} sx={{ wordWrap: "break-word", wordBreak: "break-all", whiteSpace: "pre-wrap" }}>
                serverMsg: {item.message || "-"}
              </Box>
              {item.type !== "oss" && (
                <Box sx={{ wordWrap: "break-word", wordBreak: "break-all", whiteSpace: "pre-wrap" }}>
                  traceId: {item.traceId || "-"}
                </Box>
              )}
            </Box>
          </Box>
        ))}
      </Box>
    </Box>
  )
}
