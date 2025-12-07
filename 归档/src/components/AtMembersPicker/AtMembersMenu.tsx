import React, { useContext, useEffect, useRef } from "react"
import { Virtuoso, VirtuosoHandle } from "react-virtuoso"

import { EntityAvatar } from "~/components"
import { AtGroupMemberContext, AtGroupMemberContextType, GroupMember } from "~/components/MessageTextArea/util"
import { User } from "~/entities"
import { useGetUserDisplayName } from "~/hooks"
import { AtMemberContext } from "~/Provider/AtMemberProvider"
import { Grid } from "~/system"

/**
 * At 成员列表
 * @constructor
 */
export const AtMembersMenu: React.FC = () => {
  const { onConfirmMember, formatGroupMembers } = useContext<AtGroupMemberContextType>(AtGroupMemberContext)

  const getUserDisplayName = useGetUserDisplayName()
  const MAX_HEIGHT = 150
  const DEFAULT_ITEM_HEIGHT = 52
  const { activeId } = useContext(AtMemberContext)
  const atMemberContainerRef = useRef<VirtuosoHandle>(null)

  useEffect(() => {
    atMemberContainerRef?.current?.scrollToIndex(formatGroupMembers.findIndex((item) => item.id == activeId))
  }, [activeId])
  const handleClick = (member: GroupMember) => {
    onConfirmMember?.(member)
  }
  const itemContentRenderer = (_index: number, member: GroupMember) => {
    return (
      <Grid
        key={member.id}
        onClick={() => handleClick(member)}
        gap={8}
        px={20}
        py={6}
        height={52}
        width="100%"
        className={`${activeId == member.id ? "active" : ""}`}
        sx={{
          display: "flex",
          alignItems: "center",
          cursor: "pointer",
          boxSizing: "border-box",
          "&:hover": {
            bgcolor: "common.backgroundSelected",
          },
          "&.active": {
            bgcolor: "common.backgroundSelected",
          },
        }}
      >
        {member?.id !== "-1" && <EntityAvatar entity={member as User} />}
        {getUserDisplayName(member as User)}
      </Grid>
    )
  }

  return (
    <Grid
      container
      py={8}
      width={"100%"}
      sx={{
        overflowX: "hidden",
        overflowY: "auto",
      }}
    >
      <Virtuoso
        ref={atMemberContainerRef}
        style={{ height: Math.min(MAX_HEIGHT, formatGroupMembers.length * DEFAULT_ITEM_HEIGHT), width: "100%" }}
        defaultItemHeight={DEFAULT_ITEM_HEIGHT}
        totalCount={formatGroupMembers.length}
        data={formatGroupMembers}
        itemContent={itemContentRenderer}
      />
    </Grid>
  )
}
