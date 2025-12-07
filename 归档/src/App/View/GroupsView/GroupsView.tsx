import { useRef, useState, useEffect } from "react"
import { useTranslation } from "react-i18next"
import { Virtuoso } from "react-virtuoso"

import { EmptyImage } from "~/App/View/EmptyImage"
import { MobileActionTitle } from "~/components/MobileActionTitle"
import { Box, Grid } from "~/system"
import { getQueryGroupChats } from "~/utils"

import emptyContactsImageDark from "../assets/image-empty-contacts-dark.svg?url"
import emptyContactsImageLight from "../assets/image-empty-contacts-light.svg?url"

import { GroupsViewCard } from "./GroupsViewCard"

export function GroupsView() {
  const pageSize = 200
  const { t } = useTranslation()

  const pageNo = useRef(1)
  const loading = useRef(false)
  const finished = useRef(false)
  const [isEmpty, setIsEmpty] = useState(false)
  const [list, setList] = useState<any[]>([])

  useEffect(() => {
    loadMore()
  }, [])

  const loadMore = async () => {
    if (loading.current || finished.current) {
      return
    }

    loading.current = true
    const result = await getQueryGroupChats({
      pageNo: pageNo.current,
      pageSize,
    })

    if (result) {
      const data = result.data || []
      const currentList = list.concat(data)

      pageNo.current = pageNo.current + 1
      finished.current = pageSize > data.length

      setList(currentList)
      setIsEmpty(currentList.length === 0)
    } else {
      setIsEmpty(pageNo.current === 1 && list.length === 0)
    }

    loading.current = false
  }

  return (
    <>
      <MobileActionTitle title={t("群聊管理视图")} backTo={"/contactBook"} />
      <Grid container flexDirection="column" px={10} gap={20} flexGrow={1}>
        {isEmpty ? (
          <EmptyImage
            lightSrc={emptyContactsImageLight}
            darkSrc={emptyContactsImageDark}
            translationKey="好友列表为空提示语句"
          />
        ) : (
          <Virtuoso
            endReached={loadMore}
            increaseViewportBy={200}
            data={list}
            fixedItemHeight={56}
            itemContent={(_index: number, groupChat: any) => (
              <Box px={4} py={10}>
                <GroupsViewCard key={`group-view-${groupChat.groupId}`} group={groupChat} />
              </Box>
            )}
          />
        )}
      </Grid>
    </>
  )
}
