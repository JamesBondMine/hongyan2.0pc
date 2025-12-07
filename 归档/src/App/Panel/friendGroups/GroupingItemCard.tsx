import { forwardRef, useState, useRef, useEffect } from "react"
import { Virtuoso } from "react-virtuoso"

import {
  useCustomEventListener,
  UserCardChangeEvent,
  UserCardDeleteEvent,
  UserCardOnOfflineEvent,
} from "~/App/Panel/friendGroups/event"
import { DEFAULT_FRIEND_ID } from "~/constant"
import { User } from "~/entities"
import { SvgIcon } from "~/icons"
import { session } from "~/session"
import { useFriendGroupStore } from "~/stores/friendGroups"
import { Box, Grid } from "~/system"
import { getUsersList } from "~/utils"

import { Grouping } from "./type"
import { UserCard } from "./UserCard"

type NestedListProps = {
  index: number
  data: Grouping
  groupCount?: number
  onContextMenu: () => void
}

const Footer = () => <div style={{ padding: 10, textAlign: "center" }}>loading...</div>

export const GroupingItemCard = forwardRef<HTMLDivElement, NestedListProps>(
  ({ data, groupCount, onContextMenu }, forwardedRef) => {
    const pageNo = useRef(1)
    const loading = useRef(false)
    const finished = useRef(false)
    const [isLoad, setIsLoad] = useState(false)
    const [open, setOpen] = useState(false)
    const [list, setList] = useState<User[]>([])

    useEffect(() => {
      if (open && pageNo.current === 1) {
        loadMore()
      }
    }, [open])

    useCustomEventListener(UserCardOnOfflineEvent, async () => {
      useFriendGroupStore.getState().getFriendGroupTotal()
    })

    useCustomEventListener(UserCardDeleteEvent, async ({ detail }) => {
      if (open && detail.ugUuid === data.id) {
        setList((prevState) => prevState.filter((i) => i.id !== detail.id))
        useFriendGroupStore.getState().getFriendGroupTotal()
      }
    })

    useCustomEventListener(UserCardChangeEvent, async ({ detail }) => {
      if (open) {
        pageNo.current = 1
        finished.current = false
        loadMore()
      }
    })

    const loadMore = async () => {
      if (loading.current || finished.current) {
        return
      }

      loading.current = true
      setIsLoad(true)
      const result = await getUsersList({
        pageNo: pageNo.current,
        pageSize: 200,
        excludeNotIn: {
          id: [DEFAULT_FRIEND_ID.FILE_ASSISTANT, session.userId],
        },
        where: {
          status: 1,
        },
        includeIn: {
          ugUuid: data.ugType === "-1" ? [null, data.id] : [data.id],
        },
        order: [
          ["onlineStatus", "DESC"],
          ["nicknameSort", "ASC"],
        ],
      })

      if (result) {
        const newList = result.data || []

        // 如果是第一页，直接设置；否则追加到现有列表
        if (pageNo.current === 1) {
          setList(newList)
        } else {
          setList((prevList) => [...prevList, ...newList])
        }

        pageNo.current = pageNo.current + 1
        finished.current = newList.length < 200
      }

      loading.current = false
      setIsLoad(false)
    }

    const toggleOpen = () => {
      if (data.totalCount > 0) {
        setOpen(!open)
      }
    }

    const virtuosoListStyle =
      groupCount === 1
        ? { flex: 1 }
        : {
            height: list.length * 60 > 360 ? 360 : list.length * 60,
          }

    return (
      <>
        <Grid
          ref={forwardedRef}
          container
          className="zero-card-avatar"
          gap={20}
          alignItems="center"
          justifyContent={"space-between"}
          py={10}
          px={16}
          pb={10}
          sx={{ cursor: "pointer" }}
          onClick={toggleOpen}
          onContextMenu={onContextMenu}
        >
          <Grid container gap={10} alignItems="center" height={23} className="zero-entity-card">
            <SvgIcon
              size={12}
              type="icon-arrow-right"
              rotate={open ? 90 : 0}
              style={{
                transition: "transform 0.3s ease",
              }}
            />
            <Grid color="common.foreground" typography="messageCardContent">
              {data?.text}
            </Grid>
          </Grid>
          <Grid color="appSearchInput.foregroundInputPlaceholder" typography="emojiPickerTitle">
            {data?.onlineCount}/{data?.totalCount}
          </Grid>
        </Grid>
        <Grid container mx={10} height="1px" bgcolor="friendsListDivider.border" />
        <Grid
          sx={{
            display: open ? "block" : "none",
            ...virtuosoListStyle,
          }}
          mt={5}
        >
          <Virtuoso
            style={{ height: "100%" }}
            data={list}
            endReached={loadMore}
            increaseViewportBy={200}
            itemContent={(index, item) => (
              <Box key={item.id} py={5} px={16}>
                <UserCard user={item} />
              </Box>
            )}
            components={{
              Footer: isLoad ? Footer : undefined,
            }}
          />
        </Grid>
      </>
    )
  },
)
