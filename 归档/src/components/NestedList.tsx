import { styled } from "@mui/system"
import React, { forwardRef, useEffect, useMemo, useState } from "react"
import { Virtuoso } from "react-virtuoso"
import Storage from "store"

import { GroupingItemViewCard, GroupingItemViewCardProps } from "~/App/Panel/GroupingItemViewCard"
import { ReactComponent as IconNestedList } from "~/components/assets/icon-NestedList.svg"
import { Checkbox } from "~/components/Checkbox"
import { EntityCard, EntityCardProps } from "~/components/EntityCard"
import { Conversation, GroupingsMember, User } from "~/entities"
import { Box, Grid } from "~/system"
import { EntityId } from "~/utils"

type NestedListProps = {
  formType?: number
  defaultSelected?: EntityId[]
  deluser?: EntityId[]
  selectionGroupsList?: string[]
  selectionUserIds?: (string | number)[]
  data: GroupingsMember
  handleItemClick: (itemId: string) => void
  onContextMenu: () => void
  selectUserGropps?: (data: GroupingsMember, index: number, user?: User) => void
  selectItemGropps?: (data: GroupingsMember) => void
  expandedItems: string[]
  // 分组成员容器默认展示多少条
  defaultVisibleCount?: number
} & React.ComponentProps<typeof Grid>
const gridStyles = {
  container: {
    gap: 20,
    alignItems: "center",
    justifyContent: "space-between",
    py: 10,
    px: 16,
  },
  avatar: {
    className: "zero-card-avatar",
  },
}
const MemoedVirtuosoItem = React.memo((props: EntityCardProps) => {
  return (
    <Box px={20} py={5}>
      <EntityCard {...props} />
    </Box>
  )
})

const MemoedFriendsViewCard = React.memo((props: GroupingItemViewCardProps) => (
  <Box py={5} px={16}>
    <GroupingItemViewCard {...props} />
  </Box>
))
/**
 *
 *
 * @param props 属性
 * @returns 节点
 */

export const NestedList = forwardRef<HTMLDivElement, NestedListProps>((props, forwardedRef) => {
  const {
    data,
    onContextMenu,
    formType,
    selectUserGropps,
    selectItemGropps,
    selectionGroupsList,
    selectionUserIds,
    defaultSelected,
    deluser,
    defaultVisibleCount = 10,
  } = props

  const [isOpen, setIsOpen] = useState(false)

  const itemContentRenderer = (index: number) => {
    const currentItem = data?.children[index]

    // 处理会话ID
    if (currentItem.type) {
      currentItem.id = (currentItem as unknown as Conversation).targetId
    }

    if (formType && [1, 2, 3].includes(formType)) {
      return (
        <MemoedVirtuosoItem
          key={currentItem.id}
          entity={currentItem}
          avatarNodeProps={{ size: 28 }}
          centerGridProps={{ justifyContent: "center" }}
          sx={{ cursor: "pointer" }}
          onClick={() => selectUserGropps?.(data, index, currentItem)}
          cardAddonNode={
            <Checkbox
              checked={selectionUserIds?.includes(currentItem.id)}
              disabled={defaultSelected?.includes(currentItem.id)}
            />
          }
        />
      )
    } else {
      return <MemoedFriendsViewCard key={index} user={currentItem} />
    }
  }

  const itemRightContent =
    formType && [1, 2, 3].includes(formType) ? (
      <Checkbox
        checked={selectionGroupsList?.includes(data.id)}
        onClick={(e) => {
          e.stopPropagation()

          if (deluser && deluser.length > 0) return

          selectItemGropps?.(data)
        }}
      />
    ) : (
      `${data?.onLineLength}/${data?.length}`
    )

  const height = useMemo(() => {
    // 实际展示成员大于 默认条数时，展示默认条数
    if (data.children.length >= defaultVisibleCount) {
      return formType ? defaultVisibleCount * 49 : defaultVisibleCount * 60
    }

    return formType ? data.children.length * 49 : data.children.length * 60
  }, [formType, defaultVisibleCount, data.children.length])

  function toggleOpen() {
    setIsOpen((prev) => !prev)
  }

  useEffect(() => {
    if (Storage.get("userSelectionModalOpenType") !== "open" && data.ugType === "recent_session") {
      setIsOpen(true)
      Storage.set("userSelectionModalOpenType", "open")
    }
  }, [])

  return (
    <>
      <Grid
        ref={forwardedRef}
        container
        {...gridStyles.container}
        {...gridStyles.avatar}
        pb={formType && [1, 2, 3].includes(formType) ? 4 : gridStyles.container.py}
        sx={{ cursor: "pointer" }}
        onClick={toggleOpen}
        onContextMenu={onContextMenu}
      >
        {/* 分组title的展开合并图标以及title文字 */}
        <Grid container gap={10} alignItems="center" className="zero-entity-card">
          <Grid
            sx={{
              transform: isOpen ? "rotate(90deg)" : "none",
              transition: "transform 0.3s ease",
            }}
          >
            <IconNestedList />
          </Grid>
          <Grid color="common.foreground" typography="messageCardContent">
            {data?.text} {formType && [1, 2, 3].includes(formType) && `(${data.children.length})`}
          </Grid>
        </Grid>
        {/* ----分组title的checkbox，在线/分组下总人数---- */}
        <Grid
          color="appSearchInput.foregroundInputPlaceholder"
          typography="emojiPickerTitle"
          sx={{
            paddingRight: formType ? "10px" : "0px",
          }}
        >
          {itemRightContent}
        </Grid>
      </Grid>
      {/* ----一条横线---- */}
      {!formType && !(formType && [1, 2, 3].includes(formType)) && (
        <Grid container mx={10} height="1px" bgcolor="globalSearchTitle.backgroundColorDivider" />
      )}
      {/* ----children的虚拟列表---- */}
      {isOpen && (
        <Grid sx={{ height }} mt={5}>
          <VirtuosoContainer totalCount={data.children ? data.children.length : 0} itemContent={itemContentRenderer} />
        </Grid>
      )}
    </>
  )
})

// 将成员列表滚动条默认隐藏
const VirtuosoContainer = styled(Virtuoso)`
  &::-webkit-scrollbar {
    width: 0;
  }
  &:hover {
    &::-webkit-scrollbar {
      width: 10px;
    }
  }
`
