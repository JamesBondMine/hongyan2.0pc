import { t } from "i18next"
import { Dispatch, SetStateAction } from "react"

import { Grid } from "~/system"

const SeachTabs = (props: { activeKey: string; setActiveKey: Dispatch<SetStateAction<string>> }) => {
  const { activeKey, setActiveKey } = props
  const tabsData = [
    { label: t("全局搜索联系人响应结果标题"), value: "contacts" },
    { label: t("全局搜索群组响应结果标题"), value: "groupChat" },
    { label: t("全局搜索聊天记录响应结果标题"), value: "chatHistory" },
  ]

  return (
    <Grid
      container
      position="relative"
      gap={16}
      mt={4}
      mx={10}
      sx={{
        "&::before": {
          content: '""',
          position: "absolute",
          bottom: 0,
          width: "100%",
          borderBottom: `1px solid`,
          borderColor: "rgba(115, 119, 128, 0.1)",
        },
      }}
    >
      {tabsData.map(({ label, value }, idx: number) => {
        return (
          <Grid
            height={36}
            lineHeight="36px"
            fontSize={14}
            fontWeight={500}
            position="relative"
            sx={{
              color: activeKey === value ? "primary.main" : "common.foreground",
              marginLeft: idx !== 0 ? "7px" : "0",
              fontWeight: "bolder",
              cursor: "pointer",
              "&::before": {
                content: '""',
                position: "absolute",
                bottom: 0,
                width: "100%",
                borderBottom: activeKey === value ? `2px solid` : "none",
                borderColor: "primary.main",
              },
            }}
            key={value}
            onClick={() => setActiveKey(value)}
          >
            {label}
          </Grid>
        )
      })}
    </Grid>
  )
}

export default SeachTabs
