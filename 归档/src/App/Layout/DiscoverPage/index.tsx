import React, { useEffect, useState } from "react"
import { useTranslation } from "react-i18next"

import DefaultURLIcon from "~/App/Popup/assets/icon-default-url.svg"
import emptyFriendsImageDark from "~/App/View/assets/image-empty-friend-requests-dark.svg?url"
import emptyFriendsImageLight from "~/App/View/assets/image-empty-friend-requests-light.svg?url"
import { EmptyImage } from "~/App/View/EmptyImage"
import { DiscoverPageItem } from "~/services/java/biz-sdk/FriendService"
import { bizClient } from "~/services/java/clients"
import { useConversationModel } from "~/StateManager"
import { Box, Grid, Image } from "~/system"

import WebViewDom from "../WebViewDom"

function DiscoverPage() {
  const { t } = useTranslation()
  // const [discoverPageList, setDiscoverPageList] = useState<DiscoverPageItem[]>([])
  const [openPage, setOpenPage] = useState<DiscoverPageItem>()
  const discoverPageList = useConversationModel("discoverPageList")

  const showBorder = true

  useEffect(() => {
    // getList()

    if (discoverPageList.length && discoverPageList.length === 1) {
      setOpenPage(discoverPageList[0])
    }
  }, [discoverPageList])

  async function getList() {
    try {
      const result = await bizClient.friend.getDiscoveryList()

      if (result.length) {
        // setDiscoverPageList(result)

        if (result.length === 1) {
          setOpenPage(result[0])
        }
      }
    } catch (e) {
      console.log(e)
    }
  }

  return (
    <Grid container flexGrow={1} flexWrap="nowrap" overflow="hidden" sx={{ borderTopLeftRadius: 10 }}>
      <Grid
        id="layout-panel"
        container
        flexShrink={0}
        flexWrap="nowrap"
        flexDirection="column"
        width={250}
        sx={{ overflowY: "auto" }}
      >
        <Grid container pt={20} pl={16} pb={16} color="common.foreground" typography="title" fontWeight={600}>
          {t("发现")}
        </Grid>
        {discoverPageList.map((item, index, array) => (
          <Grid
            key={item.discoverUuid}
            container
            alignItems="center"
            flexWrap="nowrap"
            sx={{
              pl: 12,
              pr: 16,
              height: 54,
              cursor: "pointer",
              backgroundColor:
                item.discoverUuid === openPage?.discoverUuid ? "card.backgroundSelected" : "common.background",
            }}
            onClick={() => {
              setOpenPage(item)
            }}
          >
            <Image
              width="36px"
              height="36px"
              src={DefaultURLIcon}
              sx={{
                borderRadius: "6px",
                border: "1px solid #D6DCDF",
                mr: 12,
                flexShrink: 0,
              }}
            />
            <Box sx={{ width: "174px", position: "relative" }}>
              <Box
                color="common.foreground"
                sx={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}
              >
                {item.discoverName}
              </Box>
              <Box
                hidden={array.length - 1 === index}
                sx={{ width: "100%", height: "1px", backgroundColor: "#E6E8EB", position: "absolute", bottom: "-16px" }}
              />
            </Box>
          </Grid>
        ))}
      </Grid>

      <Grid
        id="layout-view"
        container
        flexDirection="column"
        flexWrap="nowrap"
        flexGrow={1}
        borderLeft={showBorder ? 1 : undefined}
        borderColor="viewDivider.border"
        overflow="hidden"
        sx={{ overflowY: showBorder ? "auto" : "none", position: "relative" }}
      >
        {!openPage ? (
          <EmptyImage
            lightSrc={emptyFriendsImageLight}
            darkSrc={emptyFriendsImageDark}
            translationKey="发现空提示语句"
          />
        ) : (
          <WebViewDom
            key={openPage.discoverUrl}
            url={openPage.discoverUrl}
            isHide={false}
            isClose={false}
            containerStyle={{ zIndex: 2, borderRadius: 0 }}
            headStyle={{ backgroundColor: "#fff", borderBottom: "1px solid #E6E6E6" }}
          />
        )}
      </Grid>
    </Grid>
  )
}

export default DiscoverPage
