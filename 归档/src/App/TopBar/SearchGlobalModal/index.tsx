import { t } from "i18next"
import { Dispatch, SetStateAction, useMemo, useState } from "react"

import { Modal } from "~/components"
import { useGlobalSearchResults, useSetGlobalSearchResults, useUnsetGlobalSearchResults } from "~/hooks"
import { Grid } from "~/system"

import { SearchInput } from "../SearchInput"

import { ReactComponent as CloseIcon } from "./assets/close.svg"
import { ReactComponent as GlobalSearchIcon } from "./assets/global-search.svg"
import SearchResult from "./Result"
import SeachTabs from "./Tabs"

// 默认展示条数
export const DEFAULT_SHOW_LIST_SIZE = 5

const SearchGlobalModal = (props: { setGlobalOpen: Dispatch<SetStateAction<boolean>> }) => {
  const { setGlobalOpen } = props

  return (
    <Modal placementX="CENTER" placementY="MIDDLE" width={560} height={500} p={16}>
      <SearchGlobal setGlobalOpen={setGlobalOpen} />
    </Modal>
  )
}

export default SearchGlobalModal

export const SearchGlobal = (props: { setGlobalOpen?: Dispatch<SetStateAction<boolean>> }) => {
  const { setGlobalOpen } = props

  const [searchValue, setSearchValue] = useState("")
  const [activeKey, setActiveKey] = useState("contacts")
  const [userExpand, setUserExpand] = useState(false)
  const [groupExpand, setGroupExpand] = useState(false)
  const [messageExpand, setMessageExpand] = useState(false)

  const unsetGlobalSearchResults = useUnsetGlobalSearchResults()
  const setGlobalSearchResults = useSetGlobalSearchResults()
  const globalSearchResults = useGlobalSearchResults()

  // 查询input输入
  const onChangeInput = (keyword: string) => {
    setSearchValue(keyword)

    if (!keyword) {
      unsetGlobalSearchResults()

      return
    }

    setGlobalSearchResults(keyword)
  }

  // 联系人
  const friends = useMemo(() => {
    if (!globalSearchResults?.friends) return []

    if (!userExpand) return globalSearchResults.friends.slice(0, DEFAULT_SHOW_LIST_SIZE)

    return globalSearchResults.friends
  }, [globalSearchResults?.friends, userExpand])

  // 群组
  const groups = useMemo(() => {
    if (!globalSearchResults?.groups) return []

    if (!groupExpand) return globalSearchResults.groups.slice(0, DEFAULT_SHOW_LIST_SIZE)

    return globalSearchResults.groups
  }, [globalSearchResults?.groups, groupExpand])

  // 聊天记录
  const chatRecords = useMemo(() => {
    if (!globalSearchResults?.chatRecords) return []

    if (!messageExpand) return globalSearchResults.chatRecords.slice(0, DEFAULT_SHOW_LIST_SIZE)

    return globalSearchResults.chatRecords
  }, [globalSearchResults?.chatRecords, messageExpand])

  const virtuosoExpand = {
    contacts: { expand: userExpand, setExpand: setUserExpand },
    groupChat: { expand: groupExpand, setExpand: setGroupExpand },
    chatHistory: { expand: messageExpand, setExpand: setMessageExpand },
  }[activeKey]

  const virtuosoData = {
    contacts: friends,
    groupChat: groups,
    chatHistory: chatRecords,
  }[activeKey]

  const allCount = {
    contacts: globalSearchResults?.friends?.length,
    groupChat: globalSearchResults?.groups?.length,
    chatHistory: globalSearchResults?.chatRecords?.length,
  }[activeKey]

  // 关闭弹窗或者离开此路由
  const closeModal = () => {
    setGlobalOpen?.(false)
    // 清空查询的数据
    unsetGlobalSearchResults()
  }

  return (
    <Grid display="flex" flexDirection="column" height="100%">
      <Grid display="flex" justifyContent="space-between" alignItems="center">
        <SearchInput
          autoFocus
          placeholderText={t("搜索联系人/群组/聊天记录")}
          expanded={true}
          icon={<GlobalSearchIcon />}
          value={searchValue}
          setValue={onChangeInput}
          onClick={() => {}}
          height={36}
          expandedWidth="100%"
          style={{ borderRadius: 8 }}
        />
        {!!setGlobalOpen && (
          <Grid width={60} textAlign="center" sx={{ cursor: "pointer" }}>
            <CloseIcon onClick={() => setGlobalOpen(false)} />
          </Grid>
        )}
      </Grid>

      <SeachTabs activeKey={activeKey} setActiveKey={setActiveKey} />
      <SearchResult
        activeKey={activeKey}
        searchValue={searchValue}
        virtuosoData={virtuosoData || []}
        virtuosoExpand={virtuosoExpand!}
        allCount={allCount || 0}
        globalKeyWord={globalSearchResults?.keyword}
        closeModal={closeModal}
      />
    </Grid>
  )
}
