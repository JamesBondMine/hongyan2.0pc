import React, { useCallback, useEffect, useMemo, useState } from "react"
import { useTranslation } from "react-i18next"
import { Virtuoso } from "react-virtuoso"

import { Checkbox } from "~/components/Checkbox"
import { EntityCard, EntityCardProps } from "~/components/EntityCard"
import { Group } from "~/entities"
import { Box, Grid, Image } from "~/system"
import { EntityId } from "~/utils"

import IconDown from "./assets/icon-down.svg"
import IconTop from "./assets/icon-top.svg"

export type SelectionGroupsProps = {
  // 群组列表
  groups: Group[] | undefined
  delGroupId: string | number
  defaultSelected?: EntityId[]
  selectGroupChange(resultList: Group[]): void
}

const MemoedVirtuosoItem = React.memo((props: EntityCardProps) => {
  return (
    <Box px={20} py={5}>
      <EntityCard {...props} />
    </Box>
  )
})
export const SelectionGroups: React.FC<SelectionGroupsProps> = ({
  groups,
  selectGroupChange,
  delGroupId,
  defaultSelected,
}) => {
  const { t } = useTranslation()
  const [groupStatus, setGroupStatus] = useState<boolean>(false)
  // 全选状态
  const [allStatus, setAllStatus] = useState(false)
  // 选中的数组
  const [resultList, setResultList] = useState<Group[]>([])

  // 全选
  const setAllData = () => {
    const status = allStatus ? false : true
    setAllStatus(status)

    if (status) {
      if (groups) {
        setResultList(groups)
      }
    } else {
      if (defaultSelected && groups) {
        if (groups) {
          const arr = [...groups].filter((x) => [...defaultSelected].some((y) => y === x.id))
          setResultList([...arr])
        }
      } else {
        setResultList([])
      }
    }
  }

  useEffect(() => {
    if (groups) {
      if (resultList.length === groups?.length) {
        setAllStatus(true)
      } else {
        setAllStatus(false)
      }
    }

    selectGroupChange(resultList)
  }, [resultList])

  useEffect(() => {
    const arr = resultList.filter((item) => item.id !== delGroupId)
    setResultList([...arr])
    setAllStatus(false)
  }, [delGroupId])

  useEffect(() => {
    if (defaultSelected && groups) {
      const arr = [...groups].filter((x) => [...defaultSelected].some((y) => y === x.id))
      setResultList([...arr])
    }
  }, [defaultSelected])

  const isCheckedStatus = (id: number | string) => {
    const arr = []
    for (let i = 0; i < resultList.length; i++) {
      arr.push(resultList[i].id)
    }

    return arr.includes(id)
  }
  const selectGroup = (group: Group) => {
    if (!defaultSelected?.includes(group.id)) {
      if (isCheckedStatus(group.id)) {
        const arr = resultList.filter((item) => item.id !== group.id)
        setResultList([...arr])
        setAllStatus(false)
      } else {
        setResultList([...resultList, group])
      }
    }
  }
  const itemContentRenderer = useCallback(
    (_index: number, group: Group) => (
      <MemoedVirtuosoItem
        key={group.id}
        entity={group}
        avatarNodeProps={{ size: 28 }}
        centerGridProps={{ justifyContent: "center" }}
        sx={{ cursor: "pointer" }}
        onClick={() => selectGroup(group)}
        cardAddonNode={<Checkbox checked={isCheckedStatus(group.id)} disabled={defaultSelected?.includes(group.id)} />}
      />
    ),
    [selectGroup],
  )

  const openList = () => {
    const status = groupStatus ? false : true
    setGroupStatus(status)
  }

  return (
    <>
      <Grid
        container
        flexShrink={0}
        alignItems="center"
        justifyContent="space-between"
        height={40}
        display="flex"
        pl={20}
        pr={26}
        color="common.foreground"
        bgcolor="usersSelectionModal.background"
        typography="common"
        boxShadow="inset 0 -0.5px 0 #00000015"
        sx={{ cursor: "pointer" }}
        onClick={openList}
      >
        <Grid> {t("选择群聊")} </Grid>
        <Grid>
          {groupStatus ? <Image src={IconTop} width={8} height={16} /> : <Image src={IconDown} width={8} height={16} />}
        </Grid>
      </Grid>
      {groupStatus && (
        <>
          <Grid
            display="flex"
            pl={20}
            pr={20}
            pt={10}
            pb={10}
            container
            flexShrink={0}
            alignItems="center"
            justifyContent="space-between"
            onClick={setAllData}
          >
            {t("全选")}
            <Checkbox checked={allStatus} ml={10} />
          </Grid>
          <Grid container flexGrow={1} flexWrap="nowrap" flexDirection="column" sx={{ overflowY: "auto" }}>
            <Virtuoso fixedItemHeight={38} data={groups || []} itemContent={itemContentRenderer} />
          </Grid>
        </>
      )}
    </>
  )
}
