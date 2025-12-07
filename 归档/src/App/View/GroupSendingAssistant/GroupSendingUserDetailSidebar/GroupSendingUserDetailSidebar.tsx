import { useRequest } from "ahooks"
import { debounce, uniqBy } from "lodash"
import { useContext, useEffect, useMemo, useRef, useState, useCallback } from "react"
import { useTranslation } from "react-i18next"
import { Virtuoso, VirtuosoHandle } from "react-virtuoso"

import { GroupSendingContext } from "~/App/View/GroupSendingAssistant/GroupSendingAssistant"
import { GroupSendingContextType, TypeOfUserListSideBar } from "~/App/View/GroupSendingAssistant/type"
import { SideBar } from "~/components"
import { MobileActionTitle } from "~/components/MobileActionTitle"
import { DEFAULT_PAGINATION } from "~/constant"
import { useGetAllFriends, useGetUserDisplayName, useGroups } from "~/hooks"
import { GetGroupHairUserListResponseFragmentType } from "~/services/java/biz-sdk/type"
import { getGroupHairErrorUserList, getGroupHairUserList } from "~/services/java/groupSending"
import { loadUser } from "~/StateManager"
import { useAppSelector } from "~/store"
import { Grid } from "~/system"

import { FriendsViewCard } from "../../FriendsViewCard"

export const GroupSendingUserDetailSidebar = () => {
  const { t } = useTranslation()
  const {
    currentRecord,
    visibleOfUserListSideBar,
    setVisibleOfUserListSideBar,
    typeOfUserListSideBar,
    setCurrentRecord,
  } = useContext(GroupSendingContext) as GroupSendingContextType
  const [pageNumber, setPageNumber] = useState(1)
  const { isPlatformMobile } = useAppSelector((state) => state.app)

  const runParams = useMemo(() => ({ ...DEFAULT_PAGINATION, pageNumber }), [pageNumber])
  const isNormalType = useMemo(() => typeOfUserListSideBar === TypeOfUserListSideBar.NORMAL, [typeOfUserListSideBar])
  const getUserDisplayName = useGetUserDisplayName()
  const [list, setList] = useState<GetGroupHairUserListResponseFragmentType[]>([])

  // const getUser = useGetUser()

  const request = useMemo(() => (isNormalType ? getGroupHairUserList : getGroupHairErrorUserList), [isNormalType])
  const loadAllData = useRef(false)
  const listScrollRef = useRef<VirtuosoHandle>(null)

  const reset = () => {
    setPageNumber(1)
    loadAllData.current = false
    setList([])
  }
  useEffect(() => {
    if (!visibleOfUserListSideBar) {
      reset()
    }

    if (loadAllData.current || !currentRecord || !visibleOfUserListSideBar) return

    const params = { ...runParams, taskId: currentRecord?.id, labelId: currentRecord?.labelId }

    run(params)
  }, [isNormalType, runParams, visibleOfUserListSideBar])

  useEffect(() => {
    reset()
  }, [isNormalType])

  const { run } = useRequest(request, {
    manual: true,
    debounceWait: 100,
    onSuccess: (result) => {
      const { records } = result
      setList(uniqBy([...list, ...records], isNormalType ? "memberUid" : "errorUserUid"))

      if (records.length < runParams.pageSize) {
        // 已加载全部数据
        loadAllData.current = true
      }
    },
  })
  const handleRangeChanged = debounce(({ endIndex }: { endIndex: number }) => {
    // 到达底部,切换到下一页
    if (endIndex === list.length - 1 && !loadAllData.current) {
      setPageNumber(pageNumber + 1)
    }
  }, 100)

  // TODO: sqlite 需要用户和群组信息无法走同步，暂时解决，后续优化
  // 获取全部用户
  const usersMap = useGetAllFriends()
  // 获取全部群组
  const groupsMap = useGroups()

  const itemContentRenderer = useCallback(
    (index: number, item: GetGroupHairUserListResponseFragmentType) => {
      const userId = isNormalType ? item?.memberUid : item?.errorUserUid
      let group, user

      if (userId) {
        group = groupsMap.find((group) => group.id === userId)
      }

      if (group) {
        user = { id: group.id, avatar: group.avatar, nickname: group.name, username: group.name, isPrivateChat: true }
      } else {
        user = usersMap.find((user) => user.id === userId)

        if (!user) {
          userId && loadUser({ id: userId })
        }
      }

      return user ? (
        <Grid
          height={40}
          container
          alignItems={"center"}
          mt={12}
          style={{ width: "100%" }}
          justifyContent={"space-between"}
        >
          <Grid alignItems={"center"} gap={10} width={!isNormalType ? 150 : "100%"}>
            <FriendsViewCard user={user} />
          </Grid>
          {isNormalType ? null : (
            <Grid typography={"smaller"} color={"error.main"}>
              {t("发送失败")}
            </Grid>
          )}
        </Grid>
      ) : null
    },
    [isNormalType, loadUser, usersMap, groupsMap],
  )
  const onClickAway = () => {
    setVisibleOfUserListSideBar(false)
    setCurrentRecord()
  }

  return (
    <SideBar
      show={visibleOfUserListSideBar}
      onClickAway={onClickAway}
      height={"100%"}
      sideBarType={true}
      width={isPlatformMobile ? "100%" : 260}
      hiddenRight={isPlatformMobile ? "-100%" : undefined}
      childrenStyle={{ paddingTop: 0 }}
    >
      <Grid
        height="100%"
        bgcolor={"groupSending.userListSideBar.bgcolor"}
        display="flex"
        flexGrow={1}
        flexDirection="column"
      >
        <MobileActionTitle
          title={currentRecord?.label || t("新建群发选择用户和标签时不传label时的默认label")}
          style={{ margin: 0 }}
          onBack={onClickAway}
        />
        <Grid flexGrow={1} overflow="auto">
          <Virtuoso
            ref={listScrollRef}
            data={list}
            totalCount={list.length}
            itemContent={itemContentRenderer}
            rangeChanged={handleRangeChanged}
            increaseViewportBy={100}
          />
        </Grid>
      </Grid>
    </SideBar>
  )
}
