import { useTranslation } from "react-i18next"

import { Spin } from "~/components"
import { useFriendGroupList } from "~/stores/friendGroups"
import { Box, Grid } from "~/system"

import { GroupingItem } from "./GroupingItem"

export const FriendGroups = () => {
  const { t } = useTranslation()

  const friendGroupsList = useFriendGroupList()

  return (
    <Grid width="100%" height="100%" sx={{ flexShrink: 0 }} container flexWrap="nowrap" flexDirection="column">
      <Grid container pt={20} pl={16} pb={16} color="common.foreground" typography="title" fontWeight={600}>
        {t("分组")}
      </Grid>
      <Box flexGrow={1} overflow={"auto"}>
        <Spin
          loading={false}
          delay={150}
          style={{ height: "100%" }}
          contentStyle={{
            height: "100%",
            display: friendGroupsList.length === 1 ? "flex" : "block",
            flexDirection: "column",
          }}
        >
          {friendGroupsList.map((item, index) => (
            <GroupingItem index={index} key={item.id} data={item} groupCount={friendGroupsList.length} />
          ))}
        </Spin>
      </Box>
    </Grid>
  )
}
