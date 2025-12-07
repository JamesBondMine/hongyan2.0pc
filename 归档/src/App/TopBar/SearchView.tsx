import { useTranslation } from "react-i18next"

import { MobileActionTitle } from "~/components/MobileActionTitle"
import { Box } from "~/system"

import { SearchGlobal } from "./SearchGlobalModal"

export default () => {
  const { t } = useTranslation()

  return (
    <Box width="100%" sx={{ height: "100%", display: "flex", flexDirection: "column" }}>
      <MobileActionTitle isShowBack title={t("全局搜索占位符")} delta={-1} />

      <Box flex={1} p={10}>
        <SearchGlobal />
      </Box>
    </Box>
  )
}
